import Anthropic from "@anthropic-ai/sdk";
import type { CompletionOptions, Provider, StreamEvent } from "./types.js";

export function createAnthropicProvider(apiKey: string): Provider {
	const client = new Anthropic({ apiKey });

	return {
		name: "anthropic",

		async *complete(options: CompletionOptions): AsyncGenerator<StreamEvent> {
			const stream = client.messages.stream({
				model: options.model,
				max_tokens: options.max_tokens,
				system: options.system,
				messages: options.messages
					.filter((m) => m.role !== "system")
					.map((m) => ({
						role: m.role === "assistant" ? "assistant" : "user",
						content: m.content,
					})),
				tools: options.tools.map((t) => ({
					name: t.name,
					description: t.description,
					input_schema: t.input_schema as Anthropic.Tool.InputSchema,
				})),
				thinking: { type: "disabled" },
			});

			const ids = new Map<number, string>(); // block position -> tool call id

			for await (const event of stream) {
				if (
					event.type === "content_block_start" &&
					event.content_block.type === "tool_use"
				) {
					const { id, name } = event.content_block;
					ids.set(event.index, id);
					yield { type: "tool_use_start", id, name };
				} else if (event.type === "content_block_delta") {
					const id = ids.get(event.index);
					if (event.delta.type === "text_delta")
						yield { type: "text_delta", delta: event.delta.text };
					if (event.delta.type === "input_json_delta" && id) {
						yield {
							type: "tool_use_input_delta",
							id,
							delta: event.delta.partial_json,
						};
					}
				} else if (event.type === "content_block_stop") {
					const id = ids.get(event.index);
					if (id) yield { type: "tool_use_end", id };
				}
			}

			const { stop_reason, usage } = await stream.finalMessage();
			yield {
				type: "message_end",
				stop_reason:
					stop_reason === "tool_use" || stop_reason === "max_tokens"
						? stop_reason
						: "end_turn",
				usage: {
					input_tokens: usage.input_tokens,
					output_tokens: usage.output_tokens,
				},
			};
		},
	};
}
