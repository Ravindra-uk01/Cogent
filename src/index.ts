#!/usr/bin/env node

import { createOpenAIProvider } from "./providers/openai.js";

async function main(argv: string[]): Promise<void> {
	// console.log("cogent: hello");
	// console.log("args:", argv);

    const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("Missing OPENAI_API_KEY");

	const stream = createOpenAIProvider(apiKey).complete({
		model: process.env.OPENAI_CHAT_MODEL ?? "gpt-4.1-mini",
		system: "You are a helpful assistant. Be brief.",
		messages: [{ role: "user", content: argv.join(" ") || "Say hello" }],
		tools: [],
		max_tokens: 1000,
	});

	for await (const event of stream) {
		if (event.type === "text_delta") process.stdout.write(event.delta);
		if (event.type === "message_end") console.log("\n", event.stop_reason, event.usage);
	}
}

main(process.argv.slice(2)).catch((err) => {
	console.error("Fatal error:", err instanceof Error ? err.message : err);
	process.exit(1);
});
