import { HELP, parseArgs } from "./cli/args.js";
import { runPrintMode } from "./modes/print.js";
import { allowAll, denyAll } from "./permissions/types.js";
import { createOpenAIProvider } from "./providers/openai.js";
import { createInterface } from "node:readline/promises";
import { createPromptPermission } from "./permissions/prompt.js";

export async function main(argv: string[]): Promise<void> {
	const args = parseArgs(argv);
	if (args.help) return console.log(HELP);
	if (args.version) return console.log("cogent 0.1.0");

	// The task comes from the command line, or else from a pipe.
	const message = args.message ?? (process.stdin.isTTY ? undefined : await readStdin());
	if (!message) return console.log(HELP);

	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("Missing OPENAI_API_KEY");

		// We can only ask if a person is at the keyboard.
	const rl =
		!args.yolo && process.stdin.isTTY
			? createInterface({ input: process.stdin, output: process.stderr })
			: undefined;
	rl?.on("SIGINT", () => process.exit(130)); // Ctrl+C quits

	try {
		await runPrintMode({
			provider: createOpenAIProvider(apiKey),
			model: args.model ?? process.env.OPENAI_CHAT_MODEL ?? "gpt-4.1-mini",
			system: `You are a coding assistant working in ${process.cwd()}. Use tools to look before you answer.`,
			messages: [{ role: "user", content: message }],
			canUseTool: args.yolo ? allowAll : rl ? createPromptPermission(rl) : denyAll,
		});
	} finally {
		rl?.close(); // an open prompt would keep the program running
	}
}

async function readStdin(): Promise<string> {
	let data = "";
	process.stdin.setEncoding("utf-8");
	for await (const chunk of process.stdin) data += chunk;
	return data.trim();
}