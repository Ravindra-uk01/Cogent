import { readFile } from "node:fs/promises";
import { ALL_TOOLS } from "../tools/index.js";

const CONTEXT_FILES = [
	"AGENTS.md",
	"CLAUDE.md",
	".context",
	".cogent/context.md",
];

export async function buildSystemPrompt(extra?: string): Promise<string> {
	const parts = [
		`You are cogent, a coding assistant.
        Working directory: ${process.cwd()}
        Today: ${new Date().toDateString()}
        Read a file before editing it. Verify your changes. Be concise.`,
		`Available tools:\n${ALL_TOOLS.map((t) => `- ${t.name}: ${t.description}`).join("\n")}`,
	];

	for (const name of CONTEXT_FILES) {
		const content = await readFile(name, "utf-8").catch(() => null);
		if (content) parts.push(`--- ${name} ---\n${content}`);
	}

	if (extra) parts.push(extra);
	return parts.join("\n\n");
}
