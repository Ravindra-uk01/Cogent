import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { defineTool, schema, str } from "./types.js";
import { globToRegex, walk } from "./walk.js";

const MAX_MATCHES = 200;
const MAX_LINE = 300;

export const grepTool = defineTool({
	name: "Grep",
	description:
		"Search file contents with a regular expression. Returns file:line: text.",
	readOnly: true,
	inputSchema: schema(
		{
			pattern: str("Regular expression"),
			path: str("File or directory to search (default: current)"),
			glob: str('Only search file names matching this, such as "*.ts"'),
		},
		["pattern"],
	),
	async run(input) {
		if (!input.pattern) throw new Error("pattern is required");
		const regex = new RegExp(String(input.pattern));
		const only = input.glob ? globToRegex(String(input.glob)) : undefined;

		const matches: string[] = [];
		for await (const file of walk(String(input.path ?? "."))) {
			if (only && !only.test(basename(file))) continue;
			const content = await readFile(file, "utf-8");
			if (content.includes("\0")) continue; // binary

			for (const [i, line] of content.split(/\r?\n/).entries()) {
				if (!regex.test(line)) continue;
				if (matches.length === MAX_MATCHES) {
					matches.push(`[stopped at ${MAX_MATCHES} matches]`);
					return matches.join("\n");
				}
				matches.push(`${file}:${i + 1}: ${line.slice(0, MAX_LINE)}`);
			}
		}
		return matches.join("\n") || "No matches found";
	},
});
