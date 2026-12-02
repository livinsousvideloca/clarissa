#!/usr/bin/env python3
"""ollama-local: a tiny MCP server that lets Claude Code hand work to Ollama on studio.

Stdlib only (no pip installs). Speaks MCP over stdio (newline-delimited JSON-RPC).

Environment:
  OLLAMA_URL     Ollama base URL. Default http://127.0.0.1:11434 (right on studio).
                 From other tailnet devices: https://studio.<TAILNET>.ts.net:11434
  OLLAMA_MODEL   Default model. Default qwen3:8b.
  OLLAMA_TIMEOUT Seconds per request. Default 600.
  OLLAMA_MAX_FILE_BYTES  Per-file read cap for file_paths. Default 400000.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request

OLLAMA_URL = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434").rstrip("/")
DEFAULT_MODEL = os.environ.get("OLLAMA_MODEL", "qwen3:8b")
TIMEOUT = float(os.environ.get("OLLAMA_TIMEOUT", "600"))
MAX_FILE_BYTES = int(os.environ.get("OLLAMA_MAX_FILE_BYTES", "400000"))

SERVER_INFO = {"name": "ollama-local", "version": "0.1.0"}

TOOLS = [
    {
        "name": "local_generate",
        "description": (
            "Send a task to a local model on studio (Ollama, free, private, tailnet-only). "
            "Use for cheap or bulk work: summarizing big logs or files, classifying, extracting, "
            "first drafts, boilerplate, renaming ideas, quick Q&A. Pass file_paths to have the "
            "server read files itself, so their contents never enter Claude's context. "
            "Output is from a small model: check it before relying on it."
        ),
        "inputSchema": {
            "type": "object",
            "properties": {
                "prompt": {"type": "string", "description": "The task or question."},
                "file_paths": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Optional absolute paths of text files to include after the prompt.",
                },
                "system": {"type": "string", "description": "Optional system prompt."},
                "model": {
                    "type": "string",
                    "description": "Optional Ollama model name (see local_models). Defaults to the fast default model.",
                },
                "think": {
                    "type": "boolean",
                    "description": "Let reasoning models think first (slower, better on hard tasks). Default false.",
                },
                "max_tokens": {"type": "integer", "description": "Optional cap on output tokens."},
                "temperature": {"type": "number", "description": "Optional sampling temperature."},
            },
            "required": ["prompt"],
        },
    },
    {
        "name": "local_models",
        "description": "List the models installed on studio's Ollama, and which are loaded now.",
        "inputSchema": {"type": "object", "properties": {}},
    },
]


def http_json(path, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(
        OLLAMA_URL + path,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST" if data is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
        return json.loads(r.read().decode())


def read_files(paths):
    parts = []
    for p in paths:
        p = os.path.expanduser(p)
        try:
            with open(p, "rb") as f:
                raw = f.read(MAX_FILE_BYTES + 1)
        except OSError as e:
            raise ValueError(f"cannot read {p}: {e.strerror}")
        cut = len(raw) > MAX_FILE_BYTES
        text = raw[:MAX_FILE_BYTES].decode("utf-8", errors="replace")
        note = f" (truncated to {MAX_FILE_BYTES} bytes)" if cut else ""
        parts.append(f"\n\n===== FILE: {p}{note} =====\n{text}")
    return "".join(parts)


def tool_generate(args):
    prompt = args.get("prompt", "")
    if args.get("file_paths"):
        prompt += read_files(args["file_paths"])
    model = args.get("model") or DEFAULT_MODEL
    messages = []
    if args.get("system"):
        messages.append({"role": "system", "content": args["system"]})
    messages.append({"role": "user", "content": prompt})
    options = {}
    if args.get("max_tokens"):
        options["num_predict"] = int(args["max_tokens"])
    if args.get("temperature") is not None:
        options["temperature"] = float(args["temperature"])
    body = {"model": model, "messages": messages, "stream": False, "think": bool(args.get("think", False))}
    if options:
        body["options"] = options
    try:
        res = http_json("/api/chat", body)
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")[:500]
        if e.code == 400 and "think" in detail:  # model without thinking support
            body.pop("think")
            res = http_json("/api/chat", body)
        else:
            raise RuntimeError(f"Ollama HTTP {e.code}: {detail}")
    text = res.get("message", {}).get("content", "")
    text = re.sub(r"<think>.*?</think>\s*", "", text, flags=re.S).strip()
    toks = res.get("eval_count")
    secs = (res.get("total_duration") or 0) / 1e9
    footer = f"\n\n[local model {model}"
    if toks:
        footer += f", {toks} tokens"
    if secs:
        footer += f", {secs:.1f}s"
    footer += "]"
    return text + footer


def tool_models(_args):
    tags = http_json("/api/tags").get("models", [])
    try:
        loaded = {m["name"] for m in http_json("/api/ps").get("models", [])}
    except Exception:
        loaded = set()
    lines = [f"Ollama at {OLLAMA_URL}; default model {DEFAULT_MODEL}"]
    for m in tags:
        d = m.get("details", {})
        size_gb = m.get("size", 0) / 1e9
        flag = "  (loaded)" if m["name"] in loaded else ""
        lines.append(f"- {m['name']}: {d.get('parameter_size', '?')} params, {d.get('quantization_level', '?')}, {size_gb:.1f} GB{flag}")
    return "\n".join(lines)


HANDLERS = {"local_generate": tool_generate, "local_models": tool_models}


def reply(msg_id, result=None, error=None):
    out = {"jsonrpc": "2.0", "id": msg_id}
    if error is not None:
        out["error"] = error
    else:
        out["result"] = result
    sys.stdout.write(json.dumps(out) + "\n")
    sys.stdout.flush()


def handle(msg):
    method = msg.get("method")
    msg_id = msg.get("id")
    if msg_id is None:  # notification
        return
    if method == "initialize":
        version = msg.get("params", {}).get("protocolVersion", "2025-06-18")
        reply(msg_id, {"protocolVersion": version, "capabilities": {"tools": {}}, "serverInfo": SERVER_INFO})
    elif method == "ping":
        reply(msg_id, {})
    elif method == "tools/list":
        reply(msg_id, {"tools": TOOLS})
    elif method == "tools/call":
        params = msg.get("params", {})
        fn = HANDLERS.get(params.get("name"))
        if not fn:
            reply(msg_id, error={"code": -32602, "message": f"unknown tool {params.get('name')}"})
            return
        try:
            text = fn(params.get("arguments") or {})
            reply(msg_id, {"content": [{"type": "text", "text": text}]})
        except Exception as e:  # report to the model, don't crash the server
            reply(msg_id, {"content": [{"type": "text", "text": f"ollama-local error: {e}"}], "isError": True})
    else:
        reply(msg_id, error={"code": -32601, "message": f"method not found: {method}"})


def main():
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError:
            continue
        handle(msg)


if __name__ == "__main__":
    main()
