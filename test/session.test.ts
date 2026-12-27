import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import {
	createSession,
	loadSession,
	saveClear,
	saveMessages,
	saveModel,
} from "../src/session/store.js";

const original = process.cwd();
const dir = mkdtempSync(join(tmpdir(), "cogent-session-"));
beforeAll(() => process.chdir(dir));
afterAll(() => {
	process.chdir(original);
	rmSync(dir, { recursive: true, force: true });
});

test("saves and reloads", async () => {
	const { id } = await createSession("m", "openai");
	await saveMessages(id, [{ role: "user", content: "hello" }]);
	expect((await loadSession(id))?.messages).toEqual([
		{ role: "user", content: "hello" },
	]);
});

test("remembers a clear and a model switch", async () => {
	const { id } = await createSession("m", "openai");
	await saveMessages(id, [{ role: "user", content: "old" }]);
	await saveClear(id);
	await saveMessages(id, [{ role: "user", content: "new" }]);
	await saveModel(id, "other", "groq");

	const session = await loadSession(id);
	expect(session?.messages).toEqual([{ role: "user", content: "new" }]);
	expect(session).toMatchObject({ model: "other", provider: "groq" });
});
