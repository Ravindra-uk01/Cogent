import { readdir } from "node:fs/promises";
import { defineTool, schema, str } from "./types.js";

export const lsTool = defineTool({
	name: "Ls",
	description: "List a directory. Directory names end with a slash.",
	readOnly: true,
	inputSchema: schema({ path: str("Directory to list (default: current)") }),
	async run(input) {
		const entries = await readdir(String(input.path ?? "."), {
			withFileTypes: true,
		});
		const names = entries
			.map((e) => (e.isDirectory() ? `${e.name}/` : e.name))
			.sort();
		return names.join("\n") || "(empty directory)";
	},
});
