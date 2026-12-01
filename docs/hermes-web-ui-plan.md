# Hermes in the browser over the tailnet: plan for later

Status: **parked** (2026-11-30). For now the iPhone and MacBook reach Hermes over `ssh studio` + tmux (runbook, Hermes section). This file is the plan for a browser UI, kept for future UI development.

## Goal

Use the Hermes workspace (chat, bots, kanban, sessions) from Safari on the iPhone and from any tailnet device, with:

- nothing reachable from the home LAN or the internet,
- no new port bound to `0.0.0.0`,
- Hermes' own sign-in on top of tailnet membership,
- an easy rollback.

## Building blocks already on the Studio (Hermes, checked 2026-11-30)

| Piece | What it does | Notes |
|---|---|---|
| Host gateway (`ai.hermes.gateway`, launchd) | One gateway serves every profile and runs the kanban dispatcher | Listens on loopback only, on a random high port plus `~/.hermes/gateway.sock` |
| `webapp.enabled: true` in `~/.hermes/config.yaml` | The gateway serves the Desktop workspace as a web app | Built with `hermes webapp --build-only` |
| `hermes webapp --no-open` | Prints a one-use sign-in link | `--sign-out` signs every tab out |
| `hermes dashboard password` | Sets the username and password the dashboard and webapp use to sign in | Password goes in the password manager, never in this repo |
| `hermes serve` / `hermes dashboard` | Headless backend / config dashboard on `127.0.0.1:9119` by default | `--insecure` no longer turns auth off (June 2026 hardening) |
| `hermes gateway tickets` | Single-use tickets for a client that forwards the loopback port over SSH | The route Desktop's SSH mode uses |

## Option A (preferred): webapp on loopback + Tailscale Serve

1. **Pin the port.** **(unverified)** Find out whether the gateway's HTTP port can be fixed in `config.yaml`. If it can't, use `hermes serve --port 9119` on loopback instead. Tailscale Serve needs a stable target.
2. **Turn on auth.** `hermes dashboard password` (interactive; store it in the password manager).
3. **Enable and build the webapp.** `hermes config set webapp.enabled true`, then `hermes webapp --build-only`. ⚠️ Needs a gateway restart: `hermes gateway restart`. Let running kanban cards finish first.
4. **Publish to the tailnet only.** ⚠️ This is a `tailscale serve` change. Flag it first.
   ```bash
   TAILSCALE_BE_CLI=1 /Applications/Tailscale.app/Contents/MacOS/Tailscale serve --bg --https=8443 http://127.0.0.1:<PORT>
   ```
   Crossfade already uses `/` on port 443, so use a separate HTTPS port (8443) rather than sharing a path.
5. **Sign in from the phone.** On the Studio, run `hermes webapp --no-open`, then open the printed link on the iPhone with the host changed to `https://studio.<TAILNET>.ts.net:8443`. **(unverified)** whether the link takes a host override or needs the username/password sign-in instead.
6. **Add to Home Screen** in Safari so it opens like an app.

**Verify:** `tailscale serve status` lists the new route as tailnet only. From a device that is **not** on the tailnet, the page must not load. `lsof -nP -iTCP:<PORT> -sTCP:LISTEN` shows `127.0.0.1` only.

**Roll back:** `tailscale serve --https=8443 off`, `hermes config set webapp.enabled false`, `hermes gateway restart`, `hermes webapp --sign-out`.

## Option B: SSH tunnel, no Serve route

From a laptop: `ssh -L 9119:127.0.0.1:9119 studio`, then open `http://localhost:9119`. Nothing new is published, but it's awkward on a phone. Fine for the MacBook as a stopgap.

## Option C: our own UI

If the stock webapp doesn't fit, build a small client in the Studio Console design system (see `~/dev/design_systems`). It would talk to the gateway's API through `hermes gateway tickets` or the webapp's endpoints. It would be served like the Clarissa dashboard: loopback + `tailscale serve`, read-only first, kanban board view (`hermes kanban ls --json` and `show --json`) as the first screen. Useful as a course project. Keep the agent's ability to run tools behind Hermes' auth; never expose a tool-running endpoint without it.

## Ruled out

`hermes serve --host 0.0.0.0`, binding the webapp to the LAN, Tailscale Funnel, router port forwards, and messaging-platform gateways (Discord, Slack, WhatsApp) as a phone UI, because they reach outside the tailnet.

## Before starting

- Do H4 (Tailscale ACL so only your devices reach the Studio) first. The webapp runs shell tools as `clarissa`.
- Record the chosen port in the runbook bindings table and add H9's outcome.
