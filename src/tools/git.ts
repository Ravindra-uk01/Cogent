import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { defineTool, num, schema, str } from "./types.js";

const run = promisify(execFile);
const bool = (description: string) => ({ type: "boolean", description });

async function git(...args: string[]): Promise<string> {
	try {
		const { stdout, stderr } = await run("git", args, {
			timeout: 30_000,
			maxBuffer: 10_000_000,
		});
		return (stdout + stderr).slice(0, 50_000) || "(no output)";
	} catch (err) {
		// git sometimes explains a failure on stdout, such as "nothing to commit".
		const e = err as Error & { stdout?: string; stderr?: string };
		throw new Error(`${e.stdout ?? ""}${e.stderr ?? ""}`.trim() || e.message);
	}
}

function ref(input: unknown): string {
	const value = String(input);
	if (value.startsWith("-")) throw new Error(`Invalid value: ${value}`);
	return value;
}

const status = defineTool({
	name: "GitStatus",
	description: "Show the branch and changed files.",
	readOnly: true,
	inputSchema: schema({}),
	run: () => git("status"),
});

const log = defineTool({
	name: "GitLog",
	description: "Show recent commits, one per line.",
	readOnly: true,
	inputSchema: schema({
		limit: num("Number of commits"),
		author: str("Filter by author"),
		file: str("One file"),
	}),
	run(input) {
		const args = ["log", "--oneline", "-n", String(input.limit ?? 10)];
		if (input.author) args.push(`--author=${input.author}`);
		if (input.file) args.push("--", String(input.file));
		return git(...args);
	},
});

const diff = defineTool({
	name: "GitDiff",
	description:
		"Show staged changes by default, unstaged changes, or compare commits.",
	readOnly: true,
	inputSchema: schema({
		unstaged: bool("Show unstaged changes"),
		commit1: str("First commit or branch"),
		commit2: str("Second commit or branch"),
		file: str("One file"),
		stat: bool("Summary only"),
	}),
	run(input) {
		const commits = [input.commit1, input.commit2].filter(Boolean).map(ref);
		const args = ["diff"];
		if (!input.unstaged && commits.length === 0) args.push("--cached");
		if (input.stat) args.push("--stat");
		args.push(...commits, "--");
		if (input.file) args.push(String(input.file));
		return git(...args);
	},
});

const add = defineTool({
	name: "GitAdd",
	description: "Stage files. Use ['.'] or all=true for everything.",
	inputSchema: schema({
		paths: { type: "array", items: { type: "string" } },
		all: bool("Stage everything"),
	}),
	run(input) {
		if (input.all) return git("add", "--all");
		const paths = (input.paths ?? []) as string[];
		if (paths.length === 0) throw new Error("No files specified");
		return git("add", "--", ...paths);
	},
});

const commit = defineTool({
	name: "GitCommit",
	description: "Commit the staged changes.",
	inputSchema: schema(
		{ message: str("Commit message"), amend: bool("Amend the last commit") },
		["message"],
	),
	run(input) {
		const args = ["commit", "-m", String(input.message)];
		if (input.amend) args.push("--amend");
		return git(...args);
	},
});

const branch = defineTool({
	name: "GitBranch",
	description: "List, create or delete branches.",
	inputSchema: schema({
		action: { type: "string", enum: ["list", "create", "delete"] },
		name: str("Branch name"),
		all: bool("Include remote branches"),
	}),
	run(input) {
		if (input.action === "create") return git("branch", ref(input.name ?? ""));
		if (input.action === "delete")
			return git("branch", "-d", ref(input.name ?? ""));
		return input.all ? git("branch", "-a") : git("branch");
	},
});

const checkout = defineTool({
	name: "GitCheckout",
	description:
		"Switch branches, create one, or restore a file from the last commit.",
	inputSchema: schema({
		branch: str("Branch"),
		createNew: bool("Create it"),
		file: str("File to restore"),
	}),
	run(input) {
		if (input.file) return git("checkout", "HEAD", "--", String(input.file));
		if (!input.branch) throw new Error("Give a branch or a file");
		const name = ref(input.branch);
		return input.createNew
			? git("checkout", "-b", name)
			: git("checkout", name);
	},
});

const reset = defineTool({
	name: "GitReset",
	description:
		"Unstage changes, or reset to a commit. 'hard' discards changes.",
	inputSchema: schema({
		target: str("Commit or branch, default HEAD"),
		mode: { type: "string", enum: ["soft", "mixed", "hard"] },
		file: str("Unstage one file"),
	}),
	run(input) {
		const target = ref(input.target ?? "HEAD");
		const mode = String(input.mode ?? "mixed");
		if (!["soft", "mixed", "hard"].includes(mode))
			throw new Error(`Invalid mode: ${mode}`);
		if (!input.file) return git("reset", `--${mode}`, target);
		if (mode !== "mixed") throw new Error("A single file can only be unstaged");
		return git("reset", target, "--", String(input.file));
	},
});

export const GIT_TOOLS = [
	status,
	log,
	diff,
	add,
	commit,
	branch,
	checkout,
	reset,
];
