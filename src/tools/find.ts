import { basename, relative } from "node:path";
import { defineTool, schema, str } from "./types.js";
import { globToRegex, walk } from "./walk.js";

const MAX_RESULTS = 200;

export const findTool = defineTool({
	name: "Find",
	description:
		'Find files by glob, such as "*.ts" or "src/*.ts". Skips node_modules, .git and dist.',
	readOnly: true,
	inputSchema: schema(
		{
			pattern: str("Glob to match"),
			path: str("Directory to search (default: current)"),
		},
		["pattern"],
	),
	async run(input) {
		if (!input.pattern) throw new Error("pattern is required");
		const root = String(input.path ?? ".");
		const pattern = String(input.pattern).replace(/^(\*\*\/)+/, "");
		const regex = globToRegex(pattern);
		// A pattern with a slash matches the relative path, otherwise the name.
		const usePath = pattern.includes("/");

		const found: string[] = [];
		for await (const file of walk(root)) {
			const target = usePath
				? relative(root, file).replaceAll("\\", "/")
				: basename(file);
			if (!regex.test(target)) continue;
			if (found.length === MAX_RESULTS) {
				found.push(`[stopped at ${MAX_RESULTS} results]`);
				break;
			}
			found.push(file);
		}
		return found.join("\n") || "No files found";
	},
});
