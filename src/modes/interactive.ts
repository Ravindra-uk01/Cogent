import { createInterface } from "node:readline/promises";
import type { AgentOptions } from "../agent/types.js";
import { createPromptPermission } from "../permissions/prompt.js";
import { allowAll } from "../permissions/types.js";
import type { Message } from "../types.js";
import { type ReplState, runCommand } from "./commands.js";
import { runPrintMode } from "./print.js";

type Options = Pick<
	AgentOptions,
	"provider" | "model" | "system" | "maxTokens" | "temperature"
> & { yolo: boolean };

export async function runInteractiveMode({
	yolo,
	...agent
}: Options): Promise<void> {
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	const closed = new AbortController();
	rl.on("close", () => closed.abort()); // Ctrl+D
	rl.on("SIGINT", () => process.exit(0)); // Ctrl+C

	const canUseTool = yolo ? allowAll : createPromptPermission(rl);
	const state: ReplState = { model: agent.model, messages: [] };
	console.log(`cogent - ${agent.model}. Type /help for commands.`);

	while (true) {
		let line: string;
		try {
			line = (await rl.question("\nYou: ", { signal: closed.signal })).trim();
		} catch {
			break; // input closed
		}
		if (!line) continue;

		if (line.startsWith("/")) {
			if (runCommand(line, state)) break;
			continue;
		}

		const messages: Message[] = [
			...state.messages,
			{ role: "user", content: line },
		];
		try {
			// History is saved only if the turn succeeds.
			state.messages = await runPrintMode({
				...agent,
				model: state.model,
				messages,
				canUseTool,
			});
		} catch (err) {
			console.error("Error:", err instanceof Error ? err.message : err);
		}
	}
	rl.close();
}
