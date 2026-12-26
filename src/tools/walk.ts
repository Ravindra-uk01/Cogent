import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const SKIP = new Set(["node_modules", ".git", "dist"]);

// Yield every file under a path. A single file yields itself.
export async function* walk(path: string): AsyncGenerator<string> {
	if ((await stat(path)).isFile()) {
		yield path;
		return;
	}
	for (const entry of await readdir(path, { withFileTypes: true })) {
		const full = join(path, entry.name);
		if (entry.isFile()) yield full;
		else if (entry.isDirectory() && !SKIP.has(entry.name)) yield* walk(full);
	}
}

// "*.ts" -> a regex that matches file names
export function globToRegex(glob: string): RegExp {
	const escaped = glob
		.replace(/[.+^${}()|[\]\\]/g, "\\$&")
		.replace(/\*/g, ".*")
		.replace(/\?/g, ".");
	return new RegExp(`^${escaped}$`, "i");
}
