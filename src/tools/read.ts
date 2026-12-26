import { readFile } from "node:fs/promises";
import { defineTool, num, schema, str } from "./types.js";

export const readTool = defineTool({
	name: "Read",
	description:
		"Read a file. Lines are prefixed with line numbers. Use offset and limit for a range.",
	readOnly: true,
	inputSchema: schema(
		{
			file_path: str("File to read"),
			offset: num("First line, starting at 1"),
			limit: num("Max lines"),
		},
		["file_path"],
	),
	async run(input) {
		const lines = (await readFile(String(input.file_path), "utf-8")).split(
			"\n",
		);
		if (lines.at(-1) === "") lines.pop();
		const start = Math.max(0, Number(input.offset ?? 1) - 1);
		const end = input.limit ? start + Number(input.limit) : undefined;
		return lines
			.slice(start, end)
			.map((line, i) => `${start + i + 1}\t${line}`)
			.join("\n");
	},
});
