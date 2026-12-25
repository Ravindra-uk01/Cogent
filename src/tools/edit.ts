import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { defineTool, schema, str } from "./types.js";

export const editTool = defineTool({
	name: "Edit",
	description:
		"Replace exact text in a file. old_string must occur once, unless replace_all is true.",
	inputSchema: schema(
		{
			file_path: str("File to edit"),
			old_string: str("Exact text to replace"),
			new_string: str("Replacement text"),
			replace_all: {
				type: "boolean",
				description: "Replace every occurrence",
			},
		},
		["file_path", "old_string", "new_string"],
	),
	async run(input) {
		const path = resolve(String(input.file_path));
		const content = await readFile(path, "utf-8");

		// Models send "\n"; match the file's own line endings.
		const eol = content.includes("\r\n") ? "\r\n" : "\n";
		const toEol = (value: unknown) => String(value).replace(/\r?\n/g, eol);
		if (typeof input.new_string !== "string") {
			throw new Error("new_string is required");
		}
		const oldText = toEol(input.old_string ?? "");
		const newText = toEol(input.new_string);
		if (!oldText) throw new Error("old_string is required");
		if (oldText === newText) {
			throw new Error("old_string and new_string are the same");
		}

		const parts = content.split(oldText);
		const count = parts.length - 1;
		if (count === 0) throw new Error(`old_string not found in ${path}`);
		if (count > 1 && input.replace_all !== true) {
			throw new Error(
				`old_string occurs ${count} times. Add context or set replace_all.`,
			);
		}

		// split/join, so "$" in new_string is not treated as a pattern
		await writeFile(path, parts.join(newText), "utf-8");
		return `Replaced ${count} occurrence(s) in ${path}`;
	},
});
