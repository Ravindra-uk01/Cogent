import type { Interface } from "node:readline/promises";
import type { CanUseTool } from "./types.js";

export function describe(name: string, input: Record<string, unknown>): string {
	if (name === "Bash") return String(input.command);
	if (name === "Write" || name === "Edit") return String(input.file_path);
	return JSON.stringify(input);
}

export function createPromptPermission(
	rl: Pick<Interface, "question">,
): CanUseTool {
	const alwaysAllowed = new Set<string>();

	return async (name, input) => {
		if (alwaysAllowed.has(name)) return { behavior: "allow" };

		const question = `\nAllow ${name}: ${describe(name, input)}\n[y] yes  [a] always  [n] no (default) > `;
		const answer = (await rl.question(question)).trim().toLowerCase();

		if (answer === "a") alwaysAllowed.add(name);
		if (answer === "a" || answer === "y") return { behavior: "allow" };

		return {
			behavior: "deny",
			message: `The user denied ${name}. Do not retry; ask what they want instead.`,
		};
	};
}
