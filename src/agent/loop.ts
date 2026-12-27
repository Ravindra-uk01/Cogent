import { denyAll } from "../permissions/types.js";
import { getTool, toToolDefinitions } from "../tools/index.js";
import type { ToolResult } from "../tools/types.js";
import type {
	ContentBlock,
	Message,
	ToolResultBlock,
	Usage,
} from "../types.js";
import { compactMessages, shouldCompact } from "./compaction.js";
import type { AgentEvent, AgentOptions } from "./types.js";

const DEFAULT_MAX_TOKENS = 8192;
const DEFAULT_MAX_TURNS = 50;

interface ToolCall {
	id: string;
	name: string;
	json: string; // input arrives as JSON fragments
}

// Ask the model, run the tools it asks for, send back the results, repeat.
export async function* runAgent(
	options: AgentOptions,
): AsyncGenerator<AgentEvent> {
	const messages = [...options.messages];
	// Kept separately: compaction shortens `messages`.
	const newMessages: Message[] = [];
	const maxTurns = options.maxTurns ?? DEFAULT_MAX_TURNS;

	for (let turn = 0; turn < maxTurns; turn++) {
		if (shouldCompact(messages, options.model, options.contextLimit)) {
			const result = await compactMessages(
				messages,
				options.provider,
				options.model,
			);
			if (result) {
				const before = messages.length;
				messages.splice(0, before, ...result.messages);
				yield {
					type: "compacted",
					summary: result.summary,
					before,
					after: messages.length,
				};
			}
		}

		let text = "";
		let cutOff = false;
		const calls: ToolCall[] = [];
		let usage: Usage = { input_tokens: 0, output_tokens: 0 };

		const stream = options.provider.complete({
			model: options.model,
			system: options.system,
			messages,
			tools: toToolDefinitions(),
			max_tokens: options.maxTokens ?? DEFAULT_MAX_TOKENS,
			temperature: options.temperature,
		});

		for await (const event of stream) {
			switch (event.type) {
				case "text_delta":
					text += event.delta;
					yield event;
					break;
				case "tool_use_start":
					calls.push({ id: event.id, name: event.name, json: "" });
					break;
				case "tool_use_input_delta": {
					const call = calls.find((c) => c.id === event.id);
					if (call) call.json += event.delta;
					break;
				}
				case "message_end":
					usage = event.usage;
					cutOff = event.stop_reason === "max_tokens";
					break;
			}
		}

		// Shown to the user only; it is not part of the history.
		if (cutOff) {
			const limit = options.maxTokens ?? DEFAULT_MAX_TOKENS;
			yield {
				type: "text_delta",
				delta: `\n[warning: reply cut off at max_tokens (${limit}). Raise "maxTokens" in .cogent/settings.json]\n`,
			};
		}

		const reply: ContentBlock[] = text ? [{ type: "text", text }] : [];
		const results: ToolResultBlock[] = [];

		// Every tool call needs a result, or the next request is rejected.
		for (const call of calls) {
			const input = parseInput(call.json);
			reply.push({
				type: "tool_use",
				id: call.id,
				name: call.name,
				input: input ?? {},
			});

			yield {
				type: "tool_start",
				id: call.id,
				name: call.name,
				input: input ?? {},
			};
			const result = await runTool(options, call.name, input);
			yield {
				type: "tool_end",
				id: call.id,
				name: call.name,
				result: result.output,
				isError: result.isError,
			};

			results.push({
				type: "tool_result",
				tool_use_id: call.id,
				content: result.output,
				is_error: result.isError,
			});
		}

		// Keep the history complete, so a chat can continue from it.
		const added: Message[] = [];
		if (reply.length) added.push({ role: "assistant", content: reply });
		if (results.length) added.push({ role: "user", content: results });
		messages.push(...added);
		newMessages.push(...added);

		yield { type: "turn_end", usage };
		if (calls.length === 0) break;

		if (turn === maxTurns - 1) {
			yield {
				type: "text_delta",
				delta: `\n[stopped after ${maxTurns} turns]`,
			};
		}
	}

	yield { type: "agent_end", messages, newMessages };
}

// undefined = the model sent something that isn't a JSON object
function parseInput(json: string): Record<string, unknown> | undefined {
	try {
		const value: unknown = JSON.parse(json || "{}");
		if (value && typeof value === "object" && !Array.isArray(value)) {
			return value as Record<string, unknown>;
		}
	} catch {
		// reported to the model by runTool
	}
	return undefined;
}

async function runTool(
	options: AgentOptions,
	name: string,
	input: Record<string, unknown> | undefined,
): Promise<ToolResult> {
	const fail = (output: string) => ({ output, isError: true });

	const tool = getTool(name);
	if (!tool) return fail(`Error: Unknown tool ${name}`);
	if (!input)
		return fail("Error: tool input is not valid JSON (expected an object)");
	if (!tool.readOnly) {
		const permission = await (options.canUseTool ?? denyAll)(name, input);
		if (permission.behavior === "deny") return fail(permission.message);
	}
	return tool.execute(input);
}
