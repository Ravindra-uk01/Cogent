import { createInterface } from "node:readline/promises";
import { HELP, parseArgs } from "./cli/args.js";
import { loadSettings } from "./config/settings.js";
import { buildSystemPrompt } from "./config/system-prompt.js";
import { runInteractiveMode } from "./modes/interactive.js";
import { runPrintMode } from "./modes/print.js";
import { createPromptPermission } from "./permissions/prompt.js";
import { allowAll, denyAll } from "./permissions/types.js";
import { createOpenAIProvider } from "./providers/openai.js";

export async function main(argv: string[]): Promise<void> {
	const args = parseArgs(argv);
	if (args.help) return console.log(HELP);
	if (args.version) return console.log("cogent 0.1.0");

	const message =
		args.message ?? (process.stdin.isTTY ? undefined : await readStdin());
	const interactive = !message && !args.print && process.stdin.isTTY;
	if (!message && !interactive) return console.log(HELP);

	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("Missing OPENAI_API_KEY");

	const settings = await loadSettings();
	const agent = {
		provider: createOpenAIProvider(apiKey),
		// A flag beats settings, which beat the default.
		model:
			args.model ??
			settings.model ??
			process.env.OPENAI_CHAT_MODEL ??
			"gpt-4.1-mini",
		system: await buildSystemPrompt(settings.systemPromptExtra),
		maxTokens: settings.maxTokens,
		temperature: settings.temperature,
	};

	if (!message) return runInteractiveMode({ ...agent, yolo: args.yolo });

	const rl =
		!args.yolo && process.stdin.isTTY
			? createInterface({ input: process.stdin, output: process.stderr })
			: undefined;
	rl?.on("SIGINT", () => process.exit(130));

	try {
		await runPrintMode({
			...agent,
			messages: [{ role: "user", content: message }],
			canUseTool: args.yolo
				? allowAll
				: rl
					? createPromptPermission(rl)
					: denyAll,
		});
	} finally {
		rl?.close();
	}
}

async function readStdin(): Promise<string> {
	let data = "";
	process.stdin.setEncoding("utf-8");
	for await (const chunk of process.stdin) data += chunk;
	return data.trim();
}
