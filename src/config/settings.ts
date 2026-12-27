import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Settings } from "./types.js";

async function readSettingsFile(path: string): Promise<Settings> {
	try {
		return JSON.parse(await readFile(path, "utf-8"));
	} catch (err) {
		if ((err as NodeJS.ErrnoException).code !== "ENOENT")
			console.error(`Ignoring bad settings file: ${path}`);
		return {};
	}
}

export async function loadSettings(
	globalPath = join(homedir(), ".cogent", "settings.json"),
	projectPath = join(process.cwd(), ".cogent", "settings.json"),
): Promise<Settings> {
	const settings = {
		...(await readSettingsFile(globalPath)),
		...(await readSettingsFile(projectPath)),
	};
	if (process.env.COGENT_MODEL) settings.model = process.env.COGENT_MODEL;
	if (process.env.COGENT_PROVIDER)
		settings.provider = process.env.COGENT_PROVIDER;
	return settings;
}
