import { createInterface } from "node:readline/promises";
import { HELP, parseArgs } from "./cli/args.js";
import { loadSettings } from "./config/settings.js";
import { buildSystemPrompt } from "./config/system-prompt.js";
import { runInteractiveMode } from "./modes/interactive.js";
import { runPrintMode } from "./modes/print.js";
import { createPromptPermission } from "./permissions/prompt.js";
import { allowAll, denyAll } from "./permissions/types.js";
import {
	createProvider,
	defaultModel,
	findModel,
	isKnownModel,
	MODELS,
} from "./providers/index.js";
import {
	createSession,
	describeSessions,
	loadSession,
} from "./session/store.js";

export async function main(argv: string[]): Promise<void> {
	const args = parseArgs(argv);
	if (args.help) return console.log(HELP);
	if (args.version) return console.log("cogent 0.1.0");
	if (args.listSessions) return console.log(await describeSessions());
	if (args.listModels)
		return console.log(
			MODELS.map((m) => `${m.provider.padEnd(10)} ${m.id}`).join("\n"),
		);

	const message =
		args.message ?? (process.stdin.isTTY ? undefined : await readStdin());
	const interactive = !message && !args.print && process.stdin.isTTY;
	if (!message && !interactive) return console.log(HELP);

	const settings = await loadSettings();
	const resumed = args.session ? await loadSession(args.session) : undefined;
	if (resumed === null) throw new Error(`No such session: ${args.session}`);

	const providerName =
		args.provider ??
		findModel(args.model)?.provider ??
		resumed?.provider ??
		settings.provider ??
		"openai";
	// Only reuse a saved model if it belongs to the chosen provider.
	const saved = [resumed, settings].find(
		(s) => s?.model && (s.provider ?? providerName) === providerName,
	);
	const model = args.model ?? saved?.model ?? defaultModel(providerName);
	if (args.model && !isKnownModel(args.model, providerName))
		throw new Error(`Unknown model: ${args.model}`);

	const provider = createProvider(providerName); // fails early if the key is missing
	const session = resumed ?? (await createSession(model, providerName));
	const base = {
		model,
		system: await buildSystemPrompt(settings.systemPromptExtra),
		maxTokens: settings.maxTokens,
		temperature: settings.temperature,
		contextLimit: args.contextLimit,
	};

	if (!message) {
		const options = { ...base, providerName, yolo: args.yolo, session };
		if (args.classic || !process.stdout.isTTY)
			return runInteractiveMode(options);
		const { runTui } = await import("./tui/run.js");
		return runTui(options);
	}

	const rl =
		!args.yolo && process.stdin.isTTY
			? createInterface({ input: process.stdin, output: process.stderr })
			: undefined;
	rl?.on("SIGINT", () => process.exit(130));

	try {
		await runPrintMode({
			...base,
			provider,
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
