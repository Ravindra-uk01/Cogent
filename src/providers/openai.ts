import OpenAI from "openai";
import { getTextContent, type Message } from "../types.js";
import type { CompletionOptions, Provider, StreamEvent } from "./types.js";

// Translate our messages into OpenAI's chat format.
function toChatMessages(
	messages: Message[],
): OpenAI.Chat.ChatCompletionMessageParam[] {
	return messages.flatMap((m): OpenAI.Chat.ChatCompletionMessageParam[] => {
		if (m.role === "system") return [];
		const blocks = typeof m.content === "string" ? [] : m.content;
		const text = getTextContent(m.content);

		if (m.role === "assistant") {
			const toolCalls = blocks
				.filter((b) => b.type === "tool_use")
				.map((b) => ({
					id: b.id,
					type: "function" as const,
					function: { name: b.name, arguments: JSON.stringify(b.input) },
				}));
			return [
				{
					role: "assistant",
					content: text || null,
					...(toolCalls.length ? { tool_calls: toolCalls } : {}),
				},
			];
		}

		// OpenAI wants each tool result as its own "tool" message.
		const results = blocks.filter((b) => b.type === "tool_result");
		if (results.length) {
			return results.map((b) => ({
				role: "tool" as const,
				tool_call_id: b.tool_use_id,
				content: b.content,
			}));
		}

		return [{ role: "user", content: text }];
	});
}

export function createOpenAIProvider(
	apiKey: string,
	name = "openai",
	baseURL?: string,
): Provider {
	const client = new OpenAI({ apiKey, baseURL });

	return {
		name,

		async *complete(options: CompletionOptions): AsyncGenerator<StreamEvent> {
			const tools = options.tools.map((t) => ({
				type: "function" as const,
				function: {
					name: t.name,
					description: t.description,
					parameters: t.input_schema,
				},
			}));

			const stream = await client.chat.completions.create({
				model: options.model,
				messages: [
					{ role: "system", content: options.system },
					...toChatMessages(options.messages),
				],
				...(tools.length ? { tools } : {}),
				stream: true,
				stream_options: { include_usage: true },
				max_completion_tokens: options.max_tokens,
				...(options.temperature === undefined
					? {}
					: { temperature: options.temperature }),
			});

			// Tool calls arrive in fragments; only the first one has the id and name.
			const ids: Record<number, string> = {};
			let finishReason = "stop";
			let usage = { input_tokens: 0, output_tokens: 0 };

			for await (const chunk of stream) {
				if (chunk.usage) {
					usage = {
						input_tokens: chunk.usage.prompt_tokens,
						output_tokens: chunk.usage.completion_tokens,
					};
				}

				const choice = chunk.choices[0];
				if (!choice) continue;
				if (choice.finish_reason) finishReason = choice.finish_reason;

				if (choice.delta.content)
					yield { type: "text_delta", delta: choice.delta.content };

				for (const tc of choice.delta.tool_calls ?? []) {
					if (tc.id && !ids[tc.index]) {
						ids[tc.index] = tc.id;
						yield {
							type: "tool_use_start",
							id: tc.id,
							name: tc.function?.name ?? "",
						};
					}
					const id = ids[tc.index];
					if (id && tc.function?.arguments) {
						yield {
							type: "tool_use_input_delta",
							id,
							delta: tc.function.arguments,
						};
					}
				}
			}

			for (const id of Object.values(ids)) yield { type: "tool_use_end", id };

			yield {
				type: "message_end",
				stop_reason:
					finishReason === "tool_calls"
						? "tool_use"
						: finishReason === "length"
							? "max_tokens"
							: "end_turn",
				usage,
			};
		},
	};
}
