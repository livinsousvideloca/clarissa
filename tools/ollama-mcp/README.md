# ollama-local MCP server

Lets Claude Code hand cheap or bulk work to the local models on studio. One Python file, stdlib only, nothing to install.

Tools:

- `local_generate`: send a prompt (plus optional `file_paths`, read by the server so the file text never enters Claude's context) to an Ollama model. Default `qwen3:8b`, thinking off.
- `local_models`: list installed and loaded models.

## Install

On studio (talks to Ollama on loopback):

```bash
claude mcp add --scope user ollama-local -e OLLAMA_URL=http://127.0.0.1:11434 -- python3 ~/.local/share/clarissa/ollama-mcp/server.py
```

On the MacBook (talks to studio over the tailnet; copy `server.py` to the same path first):

```bash
claude mcp add --scope user ollama-local -e OLLAMA_URL=https://studio.<TAILNET>.ts.net:11434 -- python3 ~/.local/share/clarissa/ollama-mcp/server.py
```

Optional env: `OLLAMA_MODEL` (default model), `OLLAMA_TIMEOUT` (seconds, default 600), `OLLAMA_MAX_FILE_BYTES` (default 400000).

Check: `claude mcp list` shows `ollama-local ... Connected`. Remove: `claude mcp remove --scope user ollama-local`.

## Smoke test without Claude Code

```bash
printf '%s\n' '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"local_models","arguments":{}}}' \
  | OLLAMA_URL=<URL> python3 server.py
```
