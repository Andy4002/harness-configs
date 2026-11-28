# opencode-config

Custom [OpenCode](https://opencode.ai) configuration.

## Goal agent

Adds a `Goal` primary agent, alongside `Plan` and `Build`.

- **Mode**: `primary` (appears in Tab/Shift+Tab agent cycle)
- **Purpose**: Long-running task completion mode
- **Behavior**: keeps working through implementation, verification, and fixes until the task is complete; verifies with relevant tests/lint/typecheck/build when possible; asks only when blocked by missing information or risky decisions.

## Install

Copy `opencode.jsonc` to your OpenCode config directory:

```bash
mkdir -p ~/.config/opencode
cp opencode.jsonc ~/.config/opencode/opencode.jsonc
```

Restart OpenCode after applying config changes.
