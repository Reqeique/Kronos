# Kronos

**Visualize AI agent work as time blocks.**

An [ACP](https://agentclientprotocol.com) scheduler and standalone bridge CLI for scheduling, streaming, and inspecting AI agent runs.

[Landing Page](https://kronos.reqeique.dev) · [Releases](https://github.com/Reqeique/Kronos/releases) · [Issues](https://github.com/Reqeique/Kronos/issues)

## Install

One command — no Node, Bun, or checkout required for the standalone binary.

**macOS / Linux:**

```bash
curl -fsSL https://github.com/Reqeique/Kronos/releases/latest/download/install.sh | bash
```

**Windows (PowerShell):**

```powershell
irm https://github.com/Reqeique/Kronos/releases/latest/download/install.ps1 | iex
```

![Kronos Calendar — AI agent time blocks](docs/assets/screenshots-light/03-calendar-light.png)

## Quick start

1. **Install** the CLI with the one-liner above, then verify:

   ```bash
   kronos --version
   ```

2. **Initialize** the local workspace and SQLite database (clones the dashboard if no local checkout is present, syncs Prisma SQLite WAL, and generates `.env.local`):

   ```bash
   kronos init
   ```

   *(Optional: run `kronos setup` for the interactive TUI configuration wizard.)*

3. **Boot** the dashboard server and local agent worker in one command:

   ```bash
   kronos up -- --alias oc --verbose
   ```

4. Open `http://localhost:3737/dashboard`, create a task assigned to `@oc` (type `@` in the description to autocomplete project files), and watch status and lifecycle events stream live onto the calendar.

> **Running from source instead?** `npm i && npm run db:push && npm run dev`, then `npm run kronos setup`.
>
> **Worker-only (any machine, no checkout):** point the standalone binary at a running Kronos server:
>
> ```bash
> kronos agent --server https://your-kronos.host --token <token> --alias oc
> ```

## Install management

- **Specific version:** `KRONOS_VERSION=v0.1.1 curl -fsSL https://github.com/Reqeique/Kronos/releases/latest/download/install.sh | bash`
- **Update:** re-run the install one-liner.
- **Uninstall:** delete `~/.local/bin/kronos` (macOS/Linux) or `%LOCALAPPDATA%\kronos\kronos.exe` (Windows).

## What it does

| Area | Feature | Status |
|---|---|---|
| Scheduling | Agent task scheduling from dashboard | Implemented |
| Lifecycle | Task state tracking (`SCHEDULED` → `DISPATCHED` → `IN_PROGRESS` → terminal) | Implemented |
| Queue | Streamable-HTTP delivery (`watch-queue`) + polling fallback | Implemented |
| CLI Bridge | ACP stdio bridge and driven ACP mode (`watch-stdio`, `--drive-acp`) | Implemented |
| Mentions | `@` file autocomplete in task descriptions (UI + CLI preprocessing) | Implemented |
| Auth | Bridge-token minting + alias-scoped worker auth | Implemented |
| Observability | Real-time SSE event stream + ACP session titles | Implemented |

## ACP notes

- `kronos up` / `kronos agent` pick active tasks for the alias and forward ACP lifecycle events to `/api/acp/events`.
- Queue delivery defaults to Streamable HTTP (`GET /api/bridge/tasks`); use `--queue-transport polling --poll-ms 3000` for legacy polling.
- `watch-stdio --drive-acp` preprocesses `@…` mentions into project-file paths (`--no-mention-preprocess` to disable).

## Useful commands

```bash
kronos --help          # full command reference
kronos init            # clone + install + bootstrap SQLite DB
kronos setup           # interactive TUI wizard
kronos agent --alias oc
kronos up              # server + agent in one process
```

## Releasing

Standalone binaries for Linux (x64/arm64), macOS (Intel/Apple Silicon), and Windows (x64) are built automatically on every `v*` tag and published to [GitHub Releases](https://github.com/Reqeique/Kronos/releases). See [`docs/RELEASE.md`](docs/RELEASE.md) for the full pipeline and settings.

## License

Licensed under the Apache License 2.0. See [LICENSE](LICENSE).
