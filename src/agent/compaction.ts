import { findModel } from "../providers/index.js";
import type { Provider } from "../providers/types.js";
import type { Message } from "../types.js";

const KEEP_RECENT = 6;
const THRESHOLD = 0.75;

export const estimateTokens = (messages: Message[]) =>
	Math.ceil(JSON.stringify(messages).length / 4);

export const getContextLimit = (model: string, override?: number) =>
	override ?? findModel(model)?.contextWindow;

export function shouldCompact(
	messages: Message[],
	model: string,
	override?: number,
): boolean {
	const limit = getContextLimit(model, override);
	return limit !== undefined && estimateTokens(messages) > limit * THRESHOLD;
}

const isToolResult = (m: Message) =>
	typeof m.content !== "string" &&
	m.content.some((b) => b.type === "tool_result");

// One short line per message, for the model writing the summary.
function render(m: Message): string {
	if (typeof m.content === "string") return `${m.role}: ${m.content}`;
	const parts = m.content.map((b) => {
		if (b.type === "text") return b.text;
		if (b.type === "tool_use")
			return `[called ${b.name} ${JSON.stringify(b.input).slice(0, 200)}]`;
		return `[result: ${b.content.slice(0, 200)}]`;
	});
	return `${m.role}: ${parts.join(" ")}`;
}

export async function compactMessages(
	messages: Message[],
	provider: Provider,
	model: string,
) {
	let split = Math.max(0, messages.length - KEEP_RECENT);
	// Never separate a tool result from the call before it.
	while (split > 0 && messages.slice(split, split + 1).some(isToolResult))
		split--;
	if (split === 0) return null;

	const history = messages.slice(0, split).map(render).join("\n");
	let summary = "";
	for await (const event of provider.complete({
		model,
		system: "You summarize conversations concisely.",
		messages: [
			{
				role: "user",
				content: `Summarize what was done, which files were read or changed, and any decisions needed later.\n\n${history}`,
			},
		],
		tools: [],
		max_tokens: 1000,
	})) {
		if (event.type === "text_delta") summary += event.delta;
	}
	if (!summary.trim()) return null;

	const first: Message = {
		role: "user",
		content: `[Summary of the earlier conversation]: ${summary.trim()}`,
	};
	return {
		summary: summary.trim(),
		messages: [first, ...messages.slice(split)],
	};
}
