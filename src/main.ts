import { createInterface } from "node:readline/promises";
import { HELP, parseArgs } from "./cli/args.js";
import { loadSettings } from "./config/settings.js";
import { buildSystemPrompt } from "./config/system-prompt.js";
import { runInteractiveMode } from "./modes/interactive.js";
import { runPrintMode } from "./modes/print.js";
import { createPromptPermission } from "./permissions/prompt.js";
import { allowAll, denyAll } from "./permissions/types.js";
import { createOpenAIProvider } from "./providers/openai.js";
import { createSession, describeSessions, loadSession } from "./session/store.js";

export async function main(argv: string[]): Promise<void> {
	const args = parseArgs(argv);
	if (args.help) return console.log(HELP);
	if (args.version) return console.log("cogent 0.1.0");
	if (args.listSessions) return console.log(await describeSessions());

	const message =
		args.message ?? (process.stdin.isTTY ? undefined : await readStdin());
	const interactive = !message && !args.print && process.stdin.isTTY;
	if (!message && !interactive) return console.log(HELP);

	const apiKey = process.env.OPENAI_API_KEY;
	if (!apiKey) throw new Error("Missing OPENAI_API_KEY");

		const settings = await loadSettings();
	const resumed = args.session ? await loadSession(args.session) : undefined;
	if (resumed === null) throw new Error(`No such session: ${args.session}`);

	const model =
		args.model ?? resumed?.model ?? settings.model ?? process.env.OPENAI_CHAT_MODEL ?? "gpt-4.1-mini";
	const session = resumed ?? (await createSession(model));

	const agent = {
		provider: createOpenAIProvider(apiKey),
		model,
		system: await buildSystemPrompt(settings.systemPromptExtra),
		maxTokens: settings.maxTokens,
		temperature: settings.temperature,
	};

	if (!message) return runInteractiveMode({ ...agent, yolo: args.yolo, session });

	const rl =
		!args.yolo && process.stdin.isTTY
			? createInterface({ input: process.stdin, output: process.stderr })
			: undefined;
	rl?.on("SIGINT", () => process.exit(130));

	try {
		await runPrintMode({
			...agent,
			messages: [...session.messages, { role: "user", content: message }],
			sessionId: session.id,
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
