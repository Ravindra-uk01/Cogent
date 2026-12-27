import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, test } from "vitest";
import { getTool } from "../src/tools/index.js";

const original = process.cwd();
const dir = mkdtempSync(join(tmpdir(), "cogent-git-"));
const run = (name: string, input: Record<string, unknown> = {}) => {
	const tool = getTool(name);
	if (!tool) throw new Error(`No tool named ${name}`);
	return tool.execute(input);
};

beforeAll(() => {
	process.chdir(dir);
	execFileSync("git", ["init"]);
	execFileSync("git", ["config", "user.name", "Test"]);
	execFileSync("git", ["config", "user.email", "test@example.com"]);
	writeFileSync("a.txt", "one\n");
});
afterAll(() => {
	process.chdir(original);
	rmSync(dir, { recursive: true, force: true });
});

test("add, commit, diff and log", async () => {
	await run("GitAdd", { paths: ["a.txt"] });
	expect((await run("GitCommit", { message: "first" })).isError).toBe(false);
	writeFileSync("a.txt", "two\n");
	expect((await run("GitDiff", { unstaged: true })).output).toContain("+two");
	expect((await run("GitLog")).output).toContain("first");
});

test("flags cannot be smuggled in as commit names", async () => {
	expect((await run("GitDiff", { commit1: "--output=x" })).isError).toBe(true);
});
