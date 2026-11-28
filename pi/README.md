# Pi agent mode toggle

This folder contains a Pi coding agent extension that adds OpenCode-like agent mode cycling with `Tab`.

## What it does

`agent-mode-toggle.ts` registers a persistent agent mode:

- **build** - normal full-access coding
- **plan** - read-only exploration; `edit` and `write` tool calls are blocked
- **goal** - long-running completion mode; injects instructions to keep working until the task is complete and verified

Controls:

- `Tab` - cycle forward (`build -> plan -> goal`)
- `Shift+Tab` - cycle backward
- `/agent-mode` - show current mode
- `/agent-mode build|plan|goal` - set mode explicitly

## Install

1. Copy the extension into your Pi agent extensions directory:

```bash
mkdir -p ~/.pi/agent/extensions
cp pi/agent-mode-toggle.ts ~/.pi/agent/extensions/agent-mode-toggle.ts
```

2. Reload Pi or start a new Pi session.

3. Press `Tab` to cycle modes. You should see the mode in Pi status/footer (e.g. `🔨 build`, `⏸ plan`, `🎯 goal`).

## Configure / customize

Edit `~/.pi/agent/extensions/agent-mode-toggle.ts`:

- **Change keybindings**: update `pi.registerShortcut(Key.tab, ...)` and `Key.shift("tab")`.
- **Add/remove modes**: edit the `Mode` type, `MODES`, labels/descriptions, and mode-specific behavior.
- **Change plan restrictions**: edit `PLAN_BLOCKED_TOOLS` or add checks in the `tool_call` handler.
- **Change Goal behavior**: edit the `[AGENT MODE: GOAL]` prompt in `before_agent_start`.

## Notes

- This is a Pi extension, not OpenCode config; it uses Pi extension APIs (`registerShortcut`, `registerCommand`, `tool_call`, `before_agent_start`).
- Pi loads extensions from `~/.pi/agent/extensions/` (global) and `.pi/extensions/` (project). See Pi docs for details.
- If you have other extensions using `Tab`/`Shift+Tab`, change the shortcuts to avoid conflicts.
