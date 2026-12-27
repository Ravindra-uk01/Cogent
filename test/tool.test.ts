import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { getTool } from "../src/tools/index.js";

let dir: string;
let file: string;
beforeAll(async () => {
	dir = await mkdtemp(join(tmpdir(), "cogent-"));
	file = join(dir, "a.txt");
});
afterAll(() => rm(dir, { recursive: true, force: true }));

const run = (name: string, input: Record<string, unknown>) => {
	const tool = getTool(name);
	if (!tool) throw new Error(`No tool named ${name}`);
	return tool.execute(input);
};

test("write, edit and read", async () => {
	await run("Write", { file_path: file, content: "hello\nworld\n" });
	await run("Edit", {
		file_path: file,
		old_string: "hello",
		new_string: "$& literal",
	});
	expect((await run("Read", { file_path: file })).output).toBe(
		"1\t$& literal\n2\tworld",
	);
});

test("search tools", async () => {
	expect((await run("Ls", { path: dir })).output).toContain("a.txt");
	expect((await run("Find", { pattern: "*.txt", path: dir })).output).toContain(
		"a.txt",
	);
	expect(
		(await run("Grep", { pattern: "world", path: file })).output,
	).toContain(":2: world");
});

test("bash and errors", async () => {
	expect((await run("Bash", { command: "echo hi" })).output).toContain("hi");
	expect((await run("Bash", { command: "exit 1" })).isError).toBe(true);
	expect((await run("Read", { file_path: join(dir, "missing") })).isError).toBe(
		true,
	);
});

test("an empty path means the current folder", async () => {
	for (const [name, input] of [
		["Ls", { path: "" }],
		["Find", { pattern: "package.json", path: "" }],
		["Grep", { pattern: "cogent", path: "", glob: "package.json" }],
	] as const) {
		expect((await run(name, input)).isError).toBe(false);
	}
});
