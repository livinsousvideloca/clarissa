# CLAUDE.md: Clarissa homelab

Clarissa is Austin's 24/7 AI homelab: a Mac Studio (M5 Max, 36 GB) that serves local models over Tailscale for use alongside Claude Code, plus client and edge nodes. The full runbook is [docs/runbook.md](docs/runbook.md). Read it before changing anything on a node.

## Ground rules

- **Baseline is done.** Tailscale and the Day 1 network config are operational defaults. Do not re-walk network onboarding unless diagnosing a specific fault.
- **State assumptions** (node, OS, runtime version, current binding) before giving commands or config changes.
- **Flag before running** anything destructive, any firewall or routing change, any `tailscale serve`/ACL change, and any service or container restart. Say what changes, why, how to verify and how to roll back.
- **No public exposure.** No port forwards, no Tailscale Funnel. Prefer loopback + `tailscale serve` over binding to `0.0.0.0`.
- **No secrets in the repo or chat.** Use `<PLACEHOLDER>` names and environment variables. Never write tailnet IPs, public IPs, serials or keys into this repo; use MagicDNS names.
- **Protect stability and backups** before system-level or container changes.

## Reaching the nodes

| Name | What | How |
|---|---|---|
| `studio` | Mac Studio, always-on core | `ssh studio` (tailnet), `ssh studio-lan` (home), `ssh studio-unlock` (pre-boot FileVault unlock, home only) |

Services on the Studio: Ollama `127.0.0.1:11434` (tailnet: `https://studio.<TAILNET>.ts.net:11434` via Caddy), Open WebUI `:3000` (loopback + Serve), dashboard `:3100` (loopback + Serve), Crossfade via Tailscale Serve, Hermes Agent (loopback only; reach it with `ssh studio` + tmux, see the runbook). See the bindings table in the runbook.

**Local models from Claude Code:** the `ollama-local` MCP server (`tools/ollama-mcp/`) gives Claude Code `local_generate` and `local_models`. Hand it bulk summarizing, classifying, extraction and first drafts (pass `file_paths` so big files stay out of context); keep planning, edits and anything that must be right on Claude. Runbook Stage 2a.

## Useful checks

```bash
ssh studio 'uptime; ollama ps; docker ps --format "{{.Names}} {{.Status}}"; curl -fsS localhost:3100/healthz'
ssh studio 'TAILSCALE_BE_CLI=1 /Applications/Tailscale.app/Contents/MacOS/Tailscale status | head -5; ollama list; pmset -g batt; df -h /'
```

## Keeping the docs current

- Something surprised you or broke: add a row to **Known gotchas** in the runbook.
- A choice was made: add a row to **Decisions**.
- A node arrived or changed: update the **Nodes** table.
- Keep notes short and pasteable.

## Out of scope here

The LTspice / Breadboard Bench course app and the PLC (L5x) projects live elsewhere.
