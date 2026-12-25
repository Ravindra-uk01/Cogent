import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { defineTool, num, schema, str } from "./types.js";

const DEFAULT_TIMEOUT_MS = 120_000;
const MAX_OUTPUT = 30_000;

// On Windows prefer Git Bash, and fall back to cmd.exe if it isn't installed.
const GIT_BASH = "C:\\Program Files\\Git\\bin\\bash.exe";
const SHELL =
	process.platform !== "win32" || (existsSync(GIT_BASH) ? GIT_BASH : true);

// Kill the shell and everything it started, not only the shell.
function killTree(child: ChildProcess): void {
	if (!child.pid) return;
	if (process.platform === "win32") {
		spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
		return;
	}
	try {
		process.kill(-child.pid, "SIGKILL");
	} catch {
		// already exited
	}
}

function runCommand(command: string, timeoutMs: number): Promise<string> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, {
			shell: SHELL,
			detached: process.platform !== "win32", // own process group
			stdio: ["ignore", "pipe", "pipe"],
		});

		let output = "";
		let dropped = false;
		const collect = (chunk: string) => {
			output += chunk;
			if (output.length > MAX_OUTPUT) {
				output = output.slice(-MAX_OUTPUT); // keep the end, where errors are
				dropped = true;
			}
		};
		child.stdout.setEncoding("utf-8").on("data", collect);
		child.stderr.setEncoding("utf-8").on("data", collect);

		let timedOut = false;
		const timer = setTimeout(() => {
			timedOut = true;
			killTree(child);
		}, timeoutMs);

		child.on("error", (err) => {
			clearTimeout(timer);
			reject(err);
		});
		child.on("close", (code) => {
			clearTimeout(timer);
			const text = (dropped ? "[earlier output cut]\n" : "") + output;
			if (timedOut) {
				reject(new Error(`Timed out after ${timeoutMs} ms\n${text}`));
			} else if (code !== 0) {
				reject(new Error(`Exit code ${code}\n${text}`));
			} else {
				resolve(text || "(no output)");
			}
		});
	});
}

export const bashTool = defineTool({
	name: "Bash",
	description:
		"Run a shell command and return its stdout and stderr. Long output keeps only the end.",
	inputSchema: schema(
		{
			command: str("Command to run"),
			timeout: num(`Timeout in milliseconds (default ${DEFAULT_TIMEOUT_MS})`),
		},
		["command"],
	),
	async run(input) {
		if (!input.command) throw new Error("command is required");
		return runCommand(
			String(input.command),
			Number(input.timeout ?? DEFAULT_TIMEOUT_MS),
		);
	},
});
