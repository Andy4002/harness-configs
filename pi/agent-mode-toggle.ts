/**
 * Agent mode toggle for Pi, inspired by OpenCode Plan/Build/Goal modes.
 *
 * Provides a Tab-cyclable agent mode:
 * - build: full access, normal coding
 * - plan: read-only exploration; write/edit blocked
 * - goal: long-running completion mode; keeps working until task is done
 *
 * Usage:
 * - Tab / Shift+Tab: cycle modes
 * - /agent-mode: show current mode
 * - /agent-mode <build|plan|goal>: set mode
 */

import type { AgentMessage } from "@earendil-works/pi-agent-core";
import type { AssistantMessage, TextContent } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { Key } from "@earendil-works/pi-tui";

type Mode = "build" | "plan" | "goal";

const MODES: Mode[] = ["build", "plan", "goal"];

const PLAN_BLOCKED_TOOLS = new Set(["edit", "write"]);

function isAssistantMessage(m: AgentMessage): m is AssistantMessage {
	return m.role === "assistant" && Array.isArray(m.content);
}

function getTextContent(message: AssistantMessage): string {
	return message.content
		.filter((block): block is TextContent => block.type === "text")
		.map((block) => block.text)
		.join("\n");
}

function modeLabel(mode: Mode): string {
	if (mode === "plan") return "⏸ plan";
	if (mode === "goal") return "🎯 goal";
	return "🔨 build";
}

function modeDescription(mode: Mode): string {
	if (mode === "plan") return "Plan mode: read-only exploration, edits blocked";
	if (mode === "goal") return "Goal mode: keep working until the task is fully completed";
	return "Build mode: full access";
}

export default function agentModeToggle(pi: ExtensionAPI): void {
	let mode: Mode = "build";

	function setStatus(ctx: ExtensionContext): void {
		const color = mode === "plan" ? "warning" : mode === "goal" ? "accent" : "success";
		ctx.ui.setStatus("agent-mode", ctx.ui.theme.fg(color, modeLabel(mode)));
	}

	function persist(): void {
		pi.appendEntry("agent-mode", { mode });
	}

	function applyMode(next: Mode, ctx: ExtensionContext, notify = true): void {
		mode = next;
		setStatus(ctx);
		persist();
		if (notify) ctx.ui.notify(modeDescription(mode), "info");
	}

	function cycle(direction: 1 | -1, ctx: ExtensionContext): void {
		const idx = MODES.indexOf(mode);
		const next = MODES[(idx + direction + MODES.length) % MODES.length];
		applyMode(next, ctx);
	}

	pi.registerCommand("agent-mode", {
		description: "Show or set agent mode: build | plan | goal",
		handler: async (args, ctx) => {
			const arg = (args || "").trim().toLowerCase();
			if (!arg) {
				ctx.ui.notify(`Current mode: ${mode}. Use /agent-mode build|plan|goal`, "info");
				return;
			}
			if (!MODES.includes(arg as Mode)) {
				ctx.ui.notify("Usage: /agent-mode build|plan|goal", "warning");
				return;
			}
			applyMode(arg as Mode, ctx);
		},
	});

	pi.registerShortcut(Key.tab, {
		description: "Cycle agent mode forward",
		handler: async (ctx) => cycle(1, ctx),
	});

	pi.registerShortcut(Key.shift("tab"), {
		description: "Cycle agent mode backward",
		handler: async (ctx) => cycle(-1, ctx),
	});

	pi.on("session_start", async (_event, ctx) => {
		// Restore last mode from session entries
		for (const entry of ctx.sessionManager.getEntries()) {
			if (entry.type === "custom" && (entry as any).customType === "agent-mode") {
				const data = (entry as any).data;
				if (data?.mode && MODES.includes(data.mode)) mode = data.mode;
			}
		}
		setStatus(ctx);
	});

	pi.on("tool_call", async (event) => {
		if (mode !== "plan") return;
		if (PLAN_BLOCKED_TOOLS.has(event.toolName)) {
			return {
				block: true,
				reason: `Plan mode: ${event.toolName} is blocked. Switch to build/goal mode to make changes.`,
			};
		}
	});

	pi.on("before_agent_start", async () => {
		if (mode === "plan") {
			return {
				message: {
					customType: "agent-mode-context",
					content: `[AGENT MODE: PLAN]
You are in Plan mode - read-only exploration.
- Do not make file changes. edit/write are blocked.
- Focus on understanding code, identifying risks, and proposing a concrete plan.
- If the user wants implementation, ask them to switch to build or goal mode.`,
					display: false,
				},
			};
		}
		if (mode === "goal") {
			return {
				message: {
					customType: "agent-mode-context",
					content: `[AGENT MODE: GOAL]
You are in Goal mode.
- Fully complete the user's task before stopping.
- Break work into concrete steps and track progress when useful.
- Verify with relevant tests/lint/typecheck/build when possible; fix failures.
- Do not stop at partial progress unless blocked by missing information or a risky decision.
- When blocked, ask a specific question, then continue.`,
					display: false,
				},
			};
		}
		return;
	});

	// Optional: avoid injecting stale mode context when mode changes by tagging customType.
	pi.on("turn_end", async (event, ctx) => {
		if (mode !== "goal") return;
		if (!isAssistantMessage(event.message)) return;
		// Keep status fresh; Goal mode is intentionally persistent.
		setStatus(ctx);
		void getTextContent(event.message);
	});
}
