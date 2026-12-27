import { randomUUID } from "node:crypto";
import { type Content, GoogleGenAI, type Part } from "@google/genai";
import type { Message } from "../types.js";
import type { CompletionOptions, Provider, StreamEvent } from "./types.js";

function toContents(messages: Message[]): Content[] {
	const names = new Map<string, string>(); // call id -> tool name

	return messages
		.filter((m) => m.role !== "system")
		.map((m) => {
			const blocks =
				typeof m.content === "string"
					? [{ type: "text" as const, text: m.content }]
					: m.content;
			const parts = blocks.map((b): Part => {
				if (b.type === "text") return { text: b.text };
				if (b.type === "tool_use") {
					names.set(b.id, b.name);
					return { functionCall: { name: b.name, args: b.input } };
				}
				// Gemini matches a result to its call by tool name.
				return {
					functionResponse: {
						name: names.get(b.tool_use_id) ?? "unknown",
						response: { output: b.content, is_error: b.is_error ?? false },
					},
				};
			});
			return { role: m.role === "assistant" ? "model" : "user", parts };
		});
}

export function createGeminiProvider(apiKey: string): Provider {
	const client = new GoogleGenAI({ apiKey });

	return {
		name: "gemini",

		async *complete(options: CompletionOptions): AsyncGenerator<StreamEvent> {
			const declarations = options.tools.map((t) => ({
				name: t.name,
				description: t.description,
				parametersJsonSchema: t.input_schema,
			}));

			const stream = await client.models.generateContentStream({
				model: options.model,
				contents: toContents(options.messages),
				config: {
					systemInstruction: options.system,
					...(declarations.length
						? { tools: [{ functionDeclarations: declarations }] }
						: {}),
					maxOutputTokens: options.max_tokens,
					...(options.temperature === undefined
						? {}
						: { temperature: options.temperature }),
				},
			});

			let usage = { input_tokens: 0, output_tokens: 0 };
			let cutOff = false;
			for await (const chunk of stream) {
				if (chunk.candidates?.[0]?.finishReason === "MAX_TOKENS") cutOff = true;
				const u = chunk.usageMetadata;
				if (u)
					usage = {
						input_tokens: u.promptTokenCount ?? 0,
						output_tokens: u.candidatesTokenCount ?? 0,
					};

				for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
					if (part.text) yield { type: "text_delta", delta: part.text };
					if (part.functionCall) {
						const id = randomUUID();
						yield {
							type: "tool_use_start",
							id,
							name: part.functionCall.name ?? "",
						};
						yield {
							type: "tool_use_input_delta",
							id,
							delta: JSON.stringify(part.functionCall.args ?? {}),
						};
						yield { type: "tool_use_end", id };
					}
				}
			}

			yield {
				type: "message_end",
				stop_reason: cutOff ? "max_tokens" : "end_turn",
				usage,
			};
		},
	};
}
