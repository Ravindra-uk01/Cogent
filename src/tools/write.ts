import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { defineTool, schema, str } from "./types.js";

export const writeTool = defineTool({
	name: "Write",
	description: "Create or overwrite a file. Parent directories are created.",
	inputSchema: schema(
		{ file_path: str("File to write"), content: str("Full file content") },
		["file_path", "content"],
	),
	async run(input) {
		const path = resolve(String(input.file_path));
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, String(input.content), "utf-8");
		return `File written: ${path}`;
	},
});
