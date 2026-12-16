# Clarissa Homelab Runbook

The living runbook for Clarissa, a 24/7 AI homelab built around a Mac Studio that serves local models alongside Claude Code. It covers what is running, how it is reached, the rules it follows, what has gone wrong, and what comes next.

- **Started:** 2026-11-30
- **Source of the Day 1 facts:** the launch runbook and launch log in `~/dev/home_ai_lab/studio_setup/README.md` on the MacBook (2026-11-29). This file summarizes it and does not replace it.
- **Out of scope:** the LTspice / Breadboard Bench course work and the PLC (L5x) projects.

Anything marked **TBD** is a placeholder to fill in. Anything marked **(unverified)** has not been checked on the machine yet.

## 1. Baseline (treat as operational defaults)

### Network

- **Tailscale** connects every node. MagicDNS names are used everywhere, never raw tailnet IPs, so nothing in this repo needs an address.
- The Studio's tailnet name is `studio`. The MacBook's `~/.ssh/config` has three entries: `studio` (tailnet, works anywhere), `studio-lan` (`studio.local`, home only) and `studio-unlock` (pre-boot FileVault unlock over IPv6, home only; unused while FileVault is off).
- The Studio is on Wi-Fi today with a fixed private MAC and a DHCP reservation. Ethernet (en0) is not connected yet.
- Day 1 network config and Tailscale setup are complete. Do not re-run onboarding unless diagnosing a specific fault.

### Private bindings only

Nothing is exposed to the internet. No router port forwards, no Tailscale Funnel. A service is reachable from the tailnet either by binding to loopback and publishing it with `tailscale serve`, or (less preferred) by binding to all interfaces behind the macOS firewall, which also exposes it to the home LAN.

| Service | Port | Current binding | Target | Notes |
|---|---|---|---|---|
| SSH (Remote Login) | 22 | all interfaces, key + password | keep | Password login was kept for the FileVault SSH unlock; FileVault is off since 2026-12-02, so it can now be turned off (see H11). |
| Ollama API | 11434 | loopback (app default); tailnet via `tailscale serve --https=11434` → Caddy `127.0.0.1:11435` → Ollama (2026-12-01) | keep | Never turn on "Expose Ollama to the network". Caddy exists only to rewrite the `Host` header (see Stage 1). |
| Caddy (Host rewrite for Ollama) | 11435 | loopback, `brew services` LaunchAgent | keep | Config `/opt/homebrew/etc/Caddyfile`. Only forwards requests addressed to `studio` or the tailnet name. |
| Open WebUI | 3000 | loopback (`-p 127.0.0.1:3000:8080`), `tailscale serve --https=3000` (2026-12-01) | keep | H2 done. Same `open-webui` volume; old container kept as `open-webui-old` until sign-in is confirmed on every device. |
| Clarissa dashboard | 3100 | loopback (`DASH_BIND=127.0.0.1` in the launchd plist), `tailscale serve --https=3100` (2026-12-01) | keep | H3 done. Read-only page at `https://studio.<TAILNET>.ts.net:3100`. |
| Crossfade media server | 8765 | loopback, `tailscale serve --https=8765` | keep | Moved off 443 around 2026-12-11; old bookmarks without `:8765` now open Hermes. |
| Net tutor | 8200 | loopback, `tailscale serve --https=8200` | keep | Starts at login. |
| sysdiag-dashboard (`~/sysdiag-dashboard`, `./run.sh`) | none yet | not running | loopback on 8766 + `tailscale serve --https=8766` if wanted | Its default port is 8765, which clashes with Crossfade. |
| Bench sim dashboard (`host_bench_sim.py`) | 3200 | not running; Serve route kept | keep or remove the route | |
| Screen Sharing | 5900 | all interfaces | keep (LAN + tailnet) | |
| Hermes gateway (`hermes gateway run`) | random high port + `~/.hermes/gateway.sock` | loopback | keep | Started by Hermes Desktop. Nothing to publish. |
| Hermes Webapp (gateway, for Hermes Mobile) | 9120 | loopback, `tailscale serve` on 443 → `127.0.0.1:9120` (2026-12-16) | keep | App URL is `https://studio.<TAILNET>.ts.net` with no port; sign in with the Nous account. `webapp.enabled: true`, `public_url` set. Never Funnel. Roll back: `webapp.enabled: false`, `hermes gateway restart`. |
| Hermes backend (`hermes serve`) | 9119 default | not running | loopback only; reach it through Desktop's SSH connection | Deprecated in favour of the Webapp on 9120. Never `--host 0.0.0.0`. |

### Secrets handling

- No secrets in this repo, in chat transcripts, or in plaintext config. Use `<PLACEHOLDER>` names in docs and environment variables at runtime.
- Passwords, the FileVault recovery key and the serial number live in the password manager.
- Runtime secrets on a node go in `~/.config/clarissa/env` (`chmod 600`, never committed) or in the macOS keychain, read with `security find-generic-password -s <SERVICE> -w`.
- The repo's `.gitignore` blocks `.env`, `*.env`, `*.key` and `*.pem` as a backstop.

## 2. Nodes

Fill in the TBD cells as nodes arrive. Keep addresses out: names only.

| Node | Role | Hardware | OS | Tailnet name | Status |
|---|---|---|---|---|---|
| Mac Studio | Always-on core: models, Open WebUI, dashboard, Crossfade, storage | M5 Max 18C CPU / 32C GPU, 36 GB unified memory (460 GB/s), 512 GB SSD, Mac17,14 (MHL64LL/A) | macOS 27.2.1 | `studio` | Live since 2026-11-29 |
| MacBook Pro (2019, Intel) | Client until the Air arrives, then a headless lab node in the laptop dock (wired via a USB-C Ethernet adapter) | TBD | TBD | TBD | Live, on the tailnet |
| MacBook Air M2 16 GB | macOS work node | — | — | TBD | Planned (March) |
| Dell 16 Plus | x86 Windows lab (Network+ / Security+ VMs) | TBD | Windows 11 Pro (planned) | TBD | TBD |
| NAS (TrueNAS) | Backups, media library | In-rack 2U mini NAS: N100-class mini-ITX board + 4 × 2.5" SATA SSD (replaces the used-desktop plan) | TrueNAS | TBD | Planned (spring) |
| Jetson Orin Nano Super | Edge / CUDA node for the ArmPi | — | JetPack | TBD | Planned (May) |
| Raspberry Pi / Arduino / other boards | Microcontroller and embedded projects | TBD | TBD | TBD | TBD |

**Power:** the Studio is on a battery outlet of a CyberPower CP1350PFCLCD UPS, linked by USB. macOS shuts down at 50% UPS battery. A 54-second pull test under full GPU load passed on 2026-11-29.

**Physical layout:** every always-on node lives in a 10-inch rack above the UPS (8U now, 4U stacked on top in spring); laptops stand in a printed dock. Studio audio goes to a Topping DX1 II DAC/headphone amp on the rack's DAC shelf (USB-C to the Studio, which also powers it). See [hardware-plan.md](hardware-plan.md) and the generator in `hardware/`.

**Storage:** keep model downloads under about 150 GB until the external 2 TB SSD arrives (December plan).

## 3. Routines

### After any restart (reboot-proof since 2026-12-02)

FileVault is off and the Studio auto-logs in as `clarissa` (decided 2026-12-02, see Decisions). After a reboot or a power cut (`pmset autorestart 1`) it boots, logs in, and starts everything with no one at the keyboard:

| What | Started by |
|---|---|
| Tailscale (VPN + Serve routes for :11434, :3000, :3100, :443) | Tailscale app, "Launch at login"; Serve config is stored state |
| Ollama | Ollama app's own LaunchAgent (`com.ollama.ollama`) |
| Caddy (127.0.0.1:11435) | `sh.brew.caddy` LaunchAgent (RunAtLoad, KeepAlive) |
| OrbStack → `open-webui` container | OrbStack `app.start_at_login true`; container `--restart always` |
| Dashboard (:3100) | `local.studio-dashboard` LaunchAgent |
| Crossfade (:8765) | `com.crossfade.server` LaunchAgent |
| Hermes gateway (kanban + Telegram) | `ai.hermes.gateway` LaunchAgent |
| Claude app (Remote Control sessions) | Login Items → Claude |

Login Items (2026-12-02): Tailscale, Claude, OrbStack. Tailscale and Claude were added with `osascript -e 'tell application "System Events" to make login item at end with properties {path:"/Applications/<APP>.app", hidden:true}'` (no sudo).

**Reboot test passed 2026-12-02 00:09 (MT):** a plain restart came back with no manual steps. Within about 1 minute: auto-login as `clarissa`, Ollama, Caddy, dashboard, Crossfade, Hermes gateway (Telegram connected), `open-webui` healthy (`open-webui-old` stayed stopped), Tailscale up, and all four Serve routes answered over the tailnet. No listeners outside loopback.

The console locks 5 minutes after the display sleeps (`sysadminctl -screenLock` 300 s).

Verify from the MacBook a few minutes after power returns:

```bash
ssh studio 'uptime; ollama ps; docker ps --format "{{.Names}} {{.Status}}"; curl -fsS localhost:3100/healthz'
```

Check the settings that make it work:

```bash
ssh studio 'fdesetup status; defaults read /Library/Preferences/com.apple.loginwindow autoLoginUser; pmset -g | grep autorestart'
```

Roll back (re-encrypt): System Settings → Privacy & Security → FileVault → Turn On. That disables auto-login, and restarts go back to the old routine: `ssh studio-unlock` from home, then a login at the Studio.

### Health check (any time)

```bash
ssh studio 'TAILSCALE_BE_CLI=1 /Applications/Tailscale.app/Contents/MacOS/Tailscale status | head -5; ollama list; pmset -g batt; df -h /'
```

## 4. Local models with Claude Code: staged plan

Assumptions: Ollama (app, 0.40.19 on Day 1) stays the primary runtime on the Studio; Claude Code runs on the MacBook (and later the Air), not on the Studio itself; every path stays inside the tailnet.

### Stage 0: where things stand (done 2026-11-29)

- Ollama app with `qwen3:8b`: 74.5 tokens/s, 100% GPU, 32K context.
- Open WebUI in OrbStack on :3000, reaching Ollama at `host.docker.internal:11434`.
- Dashboard on :3100.

### Stage 1: reach Ollama over the tailnet without exposing it to the LAN (done 2026-12-01)

Ollama stays on loopback. Clients on the tailnet use **`https://studio.<TAILNET>.ts.net:11434`** (Ollama API; e.g. Enchanted on the iPhone, `OLLAMA_HOST` on the MacBook). Checked from iPhone Safari and the MacBook.

```
tailnet :11434 (HTTPS, Tailscale cert) --tailscale serve--> 127.0.0.1:11435 Caddy (Host: localhost) --> 127.0.0.1:11434 Ollama
```

Why the extra hop: Ollama on loopback answers **403 with an empty body** to any `Host` that isn't localhost or its own hostname, so serving it directly fails (both the tailnet name and plain `studio` were refused). Why HTTPS: browsers force `*.ts.net` to HTTPS, so a plain `--http` route won't load in Safari.

Setup on the Studio (as `clarissa`; `ts` is the alias below):

```bash
brew install caddy
cat > /opt/homebrew/etc/Caddyfile <<'EOF'
{
  admin off
  auto_https off
}
http://:11435 {
  bind 127.0.0.1
  @tailnet host studio studio.<TAILNET>.ts.net
  handle @tailnet {
    reverse_proxy 127.0.0.1:11434 {
      header_up Host localhost
      flush_interval -1
    }
  }
  respond 403
}
EOF
brew services start caddy
ts serve --bg --https=11434 http://127.0.0.1:11435
```

The host matcher keeps Ollama's DNS-rebinding protection: anything not addressed to `studio` or the tailnet name gets a 403 from Caddy.

Verify: `curl -s https://studio.<TAILNET>.ts.net:11434/api/tags | head -c 200` from any tailnet device.

Roll back: `ts serve --https=11434 off; brew services stop caddy` (and `brew uninstall caddy` if dropping it).

`ts` alias on the Studio (the `tailscale` command is not on PATH; define it on its own line before using it):

```bash
echo "alias ts='TAILSCALE_BE_CLI=1 /Applications/Tailscale.app/Contents/MacOS/Tailscale'" >> ~/.zshrc
```

Still to do: a Tailscale ACL so only your own devices reach the Studio's ports (H4).

### Stage 2: let Claude Code use local models

Two routes, in order of usefulness.

**2a. Local models as tools Claude Code can call (done 2026-12-02).** Claude Code stays on Claude for planning and editing, and hands bulk or private work to the Studio through `ollama-local`, a one-file stdlib Python MCP server in this repo: [tools/ollama-mcp/](../tools/ollama-mcp/README.md).

- Tools: `local_generate` (prompt, optional `file_paths` the server reads itself so file text never enters Claude's context, optional `model`, `think`, `system`, `max_tokens`) and `local_models`.
- Default model `qwen3:8b` with thinking off (about 2 s for a short answer). Ask for `qwen3.8:27b` (or `think: true`) on harder tasks.
- Studio: file at `~/.local/share/clarissa/ollama-mcp/server.py`, `/usr/bin/python3` (3.9.6), registered at user scope with `OLLAMA_URL=http://127.0.0.1:11434` (loopback, no tailnet hop). End-to-end checked 2026-12-02: `claude -p` had `qwen3:8b` summarize `server.py` via `file_paths` in 2.3 s; accurate apart from expanding MCP wrongly. The `claude` CLI on studio needs its own `/login` (separate from the desktop app).
- MacBook (2026-12-02): file at `~/.local/share/clarissa/ollama-mcp/server.py` (copied from the repo; copy again if it changes), `/usr/local/bin/python3` (3.14), `OLLAMA_URL=https://studio.<TAILNET>.ts.net:11434`. End-to-end checked: `claude -p` called `local_generate`, `qwen3:8b` answered in 0.7 s. Its answer had factual errors, which Claude caught: treat local output as a draft.
- Check: `claude mcp list` shows `ollama-local ... Connected`. Roll back: `claude mcp remove --scope user ollama-local` (nothing else to undo; no service, no listener).

Which tasks go local:

| Send to `ollama-local` | Keep on Claude |
|---|---|
| Summarizing big logs, transcripts, datasheets (pass `file_paths`) | Planning, multi-file edits, debugging |
| Classifying or tagging many items, extracting fields | Anything security-sensitive or that runs commands |
| First drafts, boilerplate, commit-message or naming ideas | Final answers that must be right |
| Private text you'd rather not send to the cloud | Work needing tools or web access |

**2b. Point Claude Code itself at a local model (experiment).** Recent Ollama releases speak the Anthropic Messages API, so Claude Code can run against a local model in a separate shell:

```bash
# A throwaway shell only. Do not put these in your normal shell profile.
export ANTHROPIC_BASE_URL=https://studio.<TAILNET>.ts.net:11434
export ANTHROPIC_AUTH_TOKEN=<ANY_NON_EMPTY_VALUE>
claude --model <LOCAL_MODEL>
```

**(unverified on 0.40.19)** Check that the endpoint answers before relying on it. Expect much weaker tool use than Claude from 8–35B models: this is for offline work and learning, not daily coding.

### Hermes Agent (Nous) on the Studio

Added 2026-11-30. Hermes runs as user `clarissa` from a source checkout in `~/.hermes/hermes-agent`, CLI wrappers in `~/.local/bin` (`hermes`, plus one alias per profile). All profiles use Ollama on `127.0.0.1:11434` (`qwen3.8:27b`, provider `ollama-launch`). Profiles today: `default`, `clarissa`, `boothby` ("@mentor"), `coder` ("Moss"). Desktop and CLI share the same `~/.hermes` state, so a profile or kanban task made in one shows up in the other.

**Launching Desktop.** `ollama launch hermes-desktop` starts the locally built, ad-hoc-signed `Hermes.app` from `apps/desktop/release/mac-arm64/` as a child of the Terminal that ran it. It prints a `sandbox_extension_issue_file ... Operation not permitted` line and keeps going: see the gotcha below. Do not press Ctrl+C or close that Terminal window, because the app and its gateway stop with it. To launch it detached instead: `open ~/.hermes/hermes-agent/apps/desktop/release/mac-arm64/Hermes.app` (**(unverified)** that it picks up the same profiles without the launcher; the logs show the app resolves `~/.hermes/hermes-agent` itself, so it should).

**Desktop or CLI for agents and teams.** Same engine underneath; pick by task.

| Task | Easier in | Why |
|---|---|---|
| Create a bot, name it, give it a title | Desktop | Point and click; `hermes profile create` + `describe` does the same in two commands |
| Group chats between bots | Desktop | Desktop owns group-chat creation, invites and retries |
| Kanban boards, swarms (workers → verifier → synthesizer), dispatch daemon, cron | CLI | `hermes kanban ...` and `hermes cron ...` expose every option and can be scripted and logged here |
| Working from the Intel MacBook, the iPhone or over a slow link | CLI | Works over `ssh studio`; Desktop needs a build for the client |
| Reproducible setup written into this runbook | CLI | Commands paste; clicks do not |

Recommendation: define profiles and kanban work in the CLI, use Desktop on the Studio (or over Screen Sharing) to watch and to run group chats.

**Gateway as a login service (2026-11-30).** One host gateway serves every profile and runs the kanban dispatcher (every 60 s). It used to belong to Desktop and kept running detached after Desktop quit. Now: `hermes gateway install --start-on-login --no-start-now`, then the Desktop-owned gateway was stopped with a plain `kill <PID>` and the launchd job `ai.hermes.gateway` took over (starts at login, restarts on crash, logs in `~/.hermes/logs/gateway.log`). Check: `hermes gateway status`. Roll back: `hermes gateway uninstall`. Desktop reopened with `open .../Hermes.app` attaches to it.

**Profiles and kanban, quick reference.**

```bash
hermes profile list                                   # models + gateway state
hermes profile describe <name> --text "<role>"        # descriptions steer kanban routing
<profile> config set model.default <model>            # per-profile model (also model.provider, model.base_url)
hermes kanban create "<title>" --assignee coder --body "<spec>" [--workspace dir:/Users/clarissa/<folder>] [--max-runtime 30m]
hermes kanban ls | show <id> | tail <id> | unblock <id>
hermes kanban swarm "<goal>" --worker "default:<title>" --worker "coder:<title>" --verifier coder --synthesizer clarissa
```

Roles (2026-11-30): `clarissa` = HBIC orchestrator, `boothby` = @mentor, `coder` = Moss, `default` = general-purpose worker for small chores. All on `qwen3.8:27b`.

**Remote access, tailnet only.** Nothing new listens on the network for any of these.

1. **CLI over SSH (primary).** `ssh studio`, then `tmux new -A -s hermes` (tmux 3.8 installed 2026-11-30) and run `hermes`, `coder`, `boothby`, `hermes kanban ...`. Detach with Ctrl-b d; the session keeps running. One-shots work without a shell: `ssh studio '~/.local/bin/hermes profile list'`.
   - **MacBook (working 2026-12-01):** alias in `~/.zshrc`: `hermes-studio` = `ssh -t studio "/opt/homebrew/bin/tmux new -A -s hermes"`. One word, lands in the shared session.
   - **iPhone (2026-11-30):** Termius, host `studio`, user `clarissa`, ED25519 key `iphone-studio` generated on the phone (comment `Termius` in `authorized_keys`). Its line is prefixed `from="100.64.0.0/10,fd7a:115c:a1e0::/48"` (Tailscale's address ranges), so the key works only over the tailnet. Password removed from the Termius host. Same tmux session as the MacBook. Revoke: delete the `Termius` line from `~/.ssh/authorized_keys` on the Studio.
2. **The Desktop window itself.** Screen Sharing to `vnc://studio` over the tailnet (already on, port 5900).
3. **Hermes Desktop on a client (later).** Desktop has an SSH connection mode: it SSHes to the host and starts `hermes serve` on the host's loopback with a one-shot session token, so the only transport is `ssh studio`. Needs a Desktop build for the client's CPU (the 2019 MacBook is Intel; the current build is arm64 only). **(unverified)** until tried from the Air or a prebuilt x64 installer.
4. **Telegram chat (2026-12-01).** Bot `@clarissa_the_bot` talks to the `clarissa` profile. Long polling, so the Studio only makes outbound connections to Telegram and opens no port. Locked to Austin's account three ways: Hermes denies unknown users by default, `TELEGRAM_ALLOWED_USERS` holds his numeric ID, and `platforms.telegram.unauthorized_dm_behavior: ignore` (strangers get no reply, not even a pairing code). Token and ID live only in `~/.hermes/profiles/clarissa/.env` (`chmod 600`), never in this repo. Check: `grep "telegram connected" ~/.hermes/logs/gateway.log | tail -1`, `clarissa pairing list`. Rotate the token: BotFather `/revoke`, replace the `TELEGRAM_BOT_TOKEN` line, `hermes gateway restart -y`. Turn off: delete the two `TELEGRAM_` lines and restart. Never set `TELEGRAM_WEBHOOK_URL` (webhook mode needs a public HTTPS listener).
5. **Not used:** `hermes serve --host 0.0.0.0`, `hermes dashboard` / `webapp` on a LAN bind, Tailscale Funnel, router forwards, Telegram webhook mode, or messaging platforms other than the locked-down Telegram bot above. If a browser route is ever needed: `hermes serve` on `127.0.0.1:9119` behind `tailscale serve`, flagged first (H9). Full plan: [hermes-web-ui-plan.md](hermes-web-ui-plan.md).

### Stage 3: breadth of models

- Keep an inventory table (model, size on disk, context, tokens/s, what it is good at) in `docs/models.md`.
- Benchmark 8B / 14B / 27–35B models on the same prompts (roadmap Phase 2). On 36 GB, mixture-of-experts models around 30–35B are the ceiling; 70B does not fit.
- Watch disk: stay under about 150 GB of models until the external SSD, then move Ollama's model store there (`OLLAMA_MODELS`).

### Stage 4: second runtimes and one endpoint

- Try `mlx_lm.server` (OpenAI-compatible) and `llama.cpp`'s `llama-server` for comparison, each on loopback with its own port and a Tailscale Serve route.
- If more than two runtimes stick, put a single OpenAI/Anthropic-compatible gateway in front so clients use one URL.

### Stage 5: more nodes

- Jetson: CUDA / TensorRT edge inference, reached over the tailnet.
- Dell / Air: clients only, no model serving.

## 5. Hardening backlog

| # | Item | Why | Status |
|---|---|---|---|
| H1 | Disable key expiry for `studio` in the Tailscale admin console | Otherwise its node key expires and the server drops off the tailnet | Done: checked 2026-11-30, the Studio's own key has no expiry |
| H2 | Bind Open WebUI to the tailnet only (`tailscale serve` to `127.0.0.1:3000`, publish the container on `127.0.0.1:3000:8080`) | It was reachable from the home LAN | Done 2026-12-01. Recreated with `docker run -d --name open-webui --restart always -p 127.0.0.1:3000:8080 -v open-webui:/app/backend/data ghcr.io/open-webui/open-webui:main`, then `ts serve --bg --https=3000 http://127.0.0.1:3000`. Roll back: `docker rm -f open-webui; docker rename open-webui-old open-webui; docker start open-webui; ts serve --https=3000 off`. Remove `open-webui-old` once sign-in works everywhere |
| H3 | Run the dashboard with `DASH_BIND=127.0.0.1` behind `tailscale serve` | It was reachable from the home LAN | Done 2026-12-01. Backed up the plist to `~/studio-dashboard.plist.bak`, `PlistBuddy -c "Add :EnvironmentVariables:DASH_BIND string 127.0.0.1"`, `launchctl bootout` + `bootstrap`, then `ts serve --bg --https=3100 http://127.0.0.1:3100`. Verified: listener `127.0.0.1:3100`, LAN (`studio.local:3100`) closed, tailnet HTTPS 200. Roll back: restore the backup, bootout/bootstrap, `ts serve --https=3100 off` |
| H4 | Tailscale ACL: only your user's devices reach the Studio's ports | Defense in depth if a device is ever shared into the tailnet | Open |
| H5 | Move the file named "SSH key" out of `~/dev/home_ai_lab/` (not read by Claude) | If it holds a private key, it belongs in `~/.ssh` or the password manager, not a project folder | Open, needs Austin |
| H6 | Put `~/dev/home_ai_lab` under version control (private) | It holds the Day 1 runbook and the dashboard code | Already done: tracked in the private `robotics-tools` repo (checked 2026-11-30). Only `room_layout/` and the "SSH key" file (H5) are untracked |
| H7 | Time Machine to the 4 TB backup drive | No backup of the Studio yet | Waiting on the December drive |
| H8 | Re-authenticate or disable key expiry for the MacBook and the iPhone | Their node keys expire 2027-05-29; after that they can't reach the Studio until they sign in again | Open |
| H9 | Hermes browser/mobile route: gateway Webapp on `127.0.0.1:9120` + `tailscale serve` on 443, Nous OAuth sign-in | Keeps the agent backend (which runs tools and shell commands) off the LAN and off the internet | Done 2026-12-16 for Hermes Mobile |
| H10 | Hermes' own security audit warns "SSH password authentication is ENABLED" on every gateway start | Expected: password login is kept for the FileVault SSH unlock (see bindings table). H4's ACL is the mitigation | Accepted, revisit with H4 |
| H11 | Turn off SSH password login on the Studio (keys only) | FileVault is off since 2026-12-02, so the pre-boot unlock no longer needs a password. Clears H10's warning. Check the MacBook and Termius keys work first | Open |
| H12 | Shorten "Turn display off when inactive" on the Studio (now 120 min) | With auto-login, the console is unlocked after a reboot until the display sleeps + 5 min | Open, optional |

## 6. Known gotchas

Add a row each time something surprises us. Newest at the bottom.

| Date | Area | Symptom | Cause / fix |
|---|---|---|---|
| 2026-11-29 | Setup | Setup Assistant could not find the MX Vertical | It will not pair over Bluetooth with its charging cable in. Restarted setup once; fallback is the cable as a wired mouse. |
| 2026-11-29 | Tailscale | "Start at login" greyed out during onboarding | Set it after onboarding finishes. |
| 2026-11-29 | FileVault | Locked Studio did not answer at its IPv4 address or `studio.local` | Pre-boot SSH answers only over IPv6. `studio-unlock` in `~/.ssh/config` points at the IPv6 address. If it changes: `ping6 -c2 ff02::1%en0`, then `ndp -an`. |
| 2026-11-29 | FileVault | After `ssh studio-unlock`, Ollama, Tailscale and OrbStack stayed stopped | SSH unlock does not log in. Log in once at the Studio. |
| 2026-11-29 | OrbStack | Did not start after login although listed in Login Items | `orb config set app.start_at_login true` |
| 2026-11-29 | Tailscale CLI | Tailscale app binary prints nothing when run by launchd | Run it with `TAILSCALE_BE_CLI=1`. |
| 2026-11-30 | Hermes Desktop | `ollama launch hermes-desktop` prints `sandbox_extension_issue_file failed for .../Hermes Helper.app/Contents/Resources: 1 (Operation not permitted)` and looks like it failed | Not a failure: the app launched and stayed up (checked over SSH: `Hermes.app` frontmost, gateway ready, 4 profiles running). The line is Chromium's helper sandbox logging to stderr, most likely because the locally built app is ad-hoc signed and runs from `~/.hermes` rather than `/Applications` (cause not confirmed). No quarantine xattr on the bundle (only `com.apple.provenance`). Fix: none needed. Leave that Terminal open (Ctrl+C or closing it stops the app), or launch with `open .../Hermes.app`. |
| 2026-11-30 | Hermes gateway | After `hermes gateway install`, `hermes gateway status` says "process is running ... but the service is not active"; launchd job exits 75 every 30 s | Desktop's gateway keeps running detached after Desktop quits and holds the one-per-host lock. Let running kanban cards finish, `kill <PID>` it (plain SIGTERM); launchd takes over within 30 s. A card running at that moment shows as "crashed" and is re-dispatched automatically. |
| 2026-11-30 | Hermes kanban | Task on `coder` blocked after two runs | `--max-runtime 15m` is too short for the 27B model writing and running code; the failure limit (2) then blocks it. Use 30m+ or no cap for code tasks. |
| 2026-11-30 | Hermes kanban | Files a worker wrote were gone after the task finished | Default workspace is `scratch`, deleted on completion. Use `--workspace dir:<abs path>` or `worktree` to keep output. |
| 2026-11-30 | iPhone SSH | Copying the Termius public key to the MacBook failed (clipboard empty, copy blocked) | Skip the clipboard: add the host in Termius with the password once, then Keychain → key → **Export to host**. The export page shows no confirmation; check `~/.ssh/authorized_keys` on the Studio for a line ending in `Termius`, then add the `from=` tailnet restriction and switch the host to the key. |
| 2026-12-01 | Hermes pairing | `hermes pairing approve` did not see the Telegram request | Pairing is per profile. Use the profile alias: `clarissa pairing approve telegram <CODE>`. |
| 2026-12-01 | Hermes gateway | `hermes gateway restart` hangs | It is a graceful restart: it waits until active chats (e.g. a Telegram turn) are idle. Ctrl+C on the waiting command is safe; the restart still happens when idle. Editing a profile's `.env` or `config set` is re-scanned live, so a restart is often not needed. |
| 2026-11-30 | Hermes CLI | `hermes` not found in a non-interactive `ssh studio '...'` | Wrappers live in `~/.local/bin`, which only the login shell adds. Use the full path: `ssh studio '~/.local/bin/hermes ...'`. |
| 2026-12-01 | MacBook | `hermes-studio`: command not found, although the runbook listed the alias | It had never been written to the MacBook's `~/.zshrc`. Fix (idempotent): `grep -q hermes-studio ~/.zshrc \|\| echo "alias hermes-studio='ssh -t studio \"/opt/homebrew/bin/tmux new -A -s hermes\"'" >> ~/.zshrc; source ~/.zshrc` |
| 2026-12-01 | Tailscale CLI | `tailscale: command not found` on the Studio | The Mac app's CLI isn't on PATH. Use the `ts` alias (Stage 1). Defining an alias and using it on the same line fails in zsh: run them on separate lines. |
| 2026-12-01 | Ollama | Tailscale Serve route to `127.0.0.1:11434` returns an empty reply (403) | Ollama rejects non-localhost `Host` headers while bound to loopback. Fix: Caddy on `127.0.0.1:11435` rewriting `Host` to `localhost` (Stage 1), not `OLLAMA_HOST=0.0.0.0`. |
| 2026-12-01 | Safari / iPhone | `http://studio.<TAILNET>.ts.net:...` turns into `https://` and fails; bare `studio` gives "server can't be found" | `ts.net` is HSTS-preloaded: publish with `--https=<port>` and use the full name. "Server can't be found" is the phone's DNS: check the Tailscale app is Connected. |
| 2026-12-16 | Hermes Webapp | Serve route on 443 existed but nothing answered on 9120 | The Webapp was enabled after the gateway started. `hermes webapp --no-open` (or `hermes gateway restart`) brings it up; a restart waits for active chats to finish. A Hermes Desktop update (1.0.0 → 1.0.6) did the restart this time and migrated profile configs. |
| 2026-12-01 | Open WebUI | Sign-in works on one device only after the recreate | Not the recreate: the account and data were intact, logs showed `signin` → 400 (wrong password). A device had a different saved password. Reset it from Admin Panel → Users on the device that is still signed in. |
| 2026-12-01 | Termius | Pasted commands get `^[[200~` junk or an unclosed quote | Bracketed paste. Keep pasted commands to one short line, or run multi-step work from the MacBook. |
| 2026-12-02 | Docker | Stopped container `open-webui-old` would start again after a reboot and compete with `open-webui` for :3000 | `restart=always` restarts even hand-stopped containers when the daemon starts. `docker update --restart=no open-webui-old` (or remove it once sign-in works everywhere). |
| 2026-12-02 | Login items | After a login, the Claude app and the Tailscale app did not start | Both login items were off (`TailscaleStartOnLogin 0`, Claude disabled in Login Items). Added both as Login Items via System Events (see Section 3); Tailscale → Settings → Launch at login does the same. |
| 2026-12-02 | Claude Code (Remote Control) | `claude mcp add` refused by the Remote Control session's auto-mode permission check | Changing Claude Code's own config needs Austin's typed go-ahead in the thread (a card tap is not enough). Then it runs. |

## 7. Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-11-29 | Keep FileVault on the Studio | Disk encryption over convenience; restarts are rare with the UPS. Superseded 2026-12-02. |
| 2026-11-29 | macOS installs updates manually | Every restart needed an unlock and a login (no longer true since 2026-12-02; revisit). |
| 2026-11-30 | Hermes is reached remotely only through `ssh studio` (CLI in tmux, or Desktop's SSH mode) and Screen Sharing; no Hermes port is published | Hermes runs tools and shell commands as `clarissa`; the tailnet SSH path is already authenticated and needs no new listener. |
| 2026-11-30 | iPhone reaches Hermes by SSH (Termius + tmux); the browser UI is parked in [hermes-web-ui-plan.md](hermes-web-ui-plan.md) | No new listener now; revisit when the phone is used daily. |
| 2026-12-01 | Ollama reaches the tailnet through `tailscale serve --https` + a loopback Caddy Host-rewrite, not `OLLAMA_HOST=0.0.0.0` | Keeps Ollama off the home LAN; Caddy is the smallest piece that gets past Ollama's Host check. |
| 2026-12-02 | Claude Code reaches local models through a small in-repo MCP server (`tools/ollama-mcp`), not a third-party package | Stdlib only, nothing to install or update, readable in one sitting; only talks to `OLLAMA_URL`. |
| 2026-12-02 | Turn FileVault off and auto-login as `clarissa` | macOS blocks auto-login with FileVault on, and nothing (Tailscale included) runs before the pre-boot unlock, which only works from the home LAN. This is the only way the Studio comes back unattended after a power cut. Trade-off: the disk is readable if the Mac is stolen. |
| 2026-12-01 | Phone chat with Hermes via a Telegram bot on the `clarissa` profile, polling mode, allowlisted to Austin | Easiest supported chat app; polling needs no inbound port. |
| 2026-12-02 | Revive the 10-inch mini rack (DeskPi RackMate T1 Plus 8U now, T0 Plus 4U stacked on top in spring; 9U desk racks are ~200 mm deep, too shallow for the Studio) on the L-desk's right end above the UPS; in-rack 2U NAS; Intel MBP becomes headless in a printed laptop dock; Opal Wi-Fi bridge until a cable reaches the desk | One tidy home for every always-on node with sub-1 m power runs; the router is in another room; low budget, so non-load-bearing parts are 3D printed at the library. |
| 2026-12-03 | Topping DX1 II as the Studio's DAC/headphone amp, on the rack's bridge shelf beside the Opal; it moves into the Opal's spot when Ethernet reaches the desk, leaving the other half for the Jetson | One USB-C cable for audio and power from the Studio, so no brick or UPS outlet; 100 × 32 mm fits a 1U shelf with the knob and jacks at the front. |
| 2026-12-07 | Plan a fast storage tier between the Studio SSD and the NAS: one 2 TB NVMe in a USB4 enclosure on the Studio, bought later (on sale, or under 100 GB free) | The model library and datasets outgrow 512 GB, and the NAS over 2.5G is too slow for model loads. Studio was at 253 GB used, 64 GB of it models. Single drive, so re-downloadable data only until the NAS backs it up. |
| 2026-12-16 | Hermes Mobile reaches Hermes through the gateway Webapp on loopback 9120, published by `tailscale serve` on 443 (supersedes the SSH-only rule of 2026-11-30 for the phone) | The app wants an HTTPS address with no port; Serve gives tailnet-only TLS with no new LAN listener. Crossfade moved to :8765 to free 443. |
| 2026-12-08 | Drop the Opal Wi-Fi bridge from the rack plan (supersedes the bridge in the 2026-12-02 and 2026-12-03 rows). The Studio stays on its own Wi-Fi for internet; the unmanaged switch is rack-only until a house cable reaches patch jack 4. The DX1 takes the right half of the shelf, the Jetson the left | The Studio's Wi-Fi 7 link measured 634 Mbps down / 539 up; a Wi-Fi 5 bridge with 1G ports would roughly halve that for every wired node. Saves about $40. The NAS and Jetson get no internet until the cable run, and neither arrives before spring. |

## 8. Open questions for Austin

1. Is the file named "SSH key" in `~/dev/home_ai_lab/` a private key? If so, should it move to `~/.ssh` or the password manager (H5)?
2. Is it fine for Open WebUI and the dashboard to stay visible on the home LAN for now, or should H2/H3 happen next?
3. Should the Day 1 runbook and dashboard code move into this repo, or stay in `~/dev/home_ai_lab` with this runbook linking to them?
4. Which Raspberry Pi, Arduino and other boards do you have now, so the nodes table can list them?
5. Is a wired Ethernet run to the Studio planned? It would make the network more predictable after a reboot than Wi-Fi.
