import { runAgent } from "../agent/loop.js";
import type { AgentOptions } from "../agent/types.js";
import type { Message } from "../types.js";

export async function runPrintMode(options: AgentOptions): Promise<Message[]> {
	let history = options.messages;
	for await (const event of runAgent(options)) {
		switch (event.type) {
			case "text_delta":
				process.stdout.write(event.delta);
				break;
			case "tool_start":
				console.error(`\n[${event.name}] ${JSON.stringify(event.input)}`);
				break;
			case "tool_end":
				console.error(
					`${event.isError ? "✗" : "✓"} ${event.result.slice(0, 200)}`,
				);
				break;
			case "turn_end":
				console.error(
					`\n[tokens: in=${event.usage.input_tokens} out=${event.usage.output_tokens}]`,
				);
				break;
			case "agent_end":
				history = event.messages;
				process.stdout.write("\n");
				break;
		}
	}
	return history;
}
