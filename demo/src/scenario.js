export const NODES = {
	main: ["main.ts", 40, 40],
	config: ["settings + prompt", 260, 40],
	ui: ["print / TUI", 40, 160],
	session: ["session store", 260, 160],
	loop: ["runAgent()", 40, 280],
	provider: ["provider.complete()", 260, 280],
	permission: ["canUseTool()", 40, 400],
	tool: ["tool.execute()", 260, 400],
};

export const EDGES = [
	["main", "config"],
	["main", "session"],
	["main", "ui"],
	["ui", "session"],
	["ui", "loop"],
	["loop", "provider"],
	["loop", "permission"],
	["loop", "tool"],
	["permission", "tool"],
];

export function buildSteps(mode, answer) {
	const tui = mode === "tui";
	const allow = answer === "allow";
	const task = "count the tools and write the answer to TOOLS.md";
	const use = (id, name, input) => ({
		role: "assistant",
		content: [{ type: "tool_use", id, name, input }],
	});
	const result = (id, content, is_error = false) => ({
		role: "user",
		content: [{ type: "tool_result", tool_use_id: id, content, is_error }],
	});
	const written = allow ? "File written: TOOLS.md" : "The user denied Write.";
	const answerText = allow
		? "I wrote the count to TOOLS.md."
		: "There are 15 tools. I did not write the file.";

	return [
		{
			node: "main",
			title: "Read the command line",
			data: { message: task, yolo: false },
			term: tui ? "$ cogent" : `$ cogent "${task}"`,
		},
		{
			node: "config",
			title: "Load settings, build the system prompt",
			data: { model: "gpt-4.1-mini", system: "You are cogent..." },
		},
		{
			node: "session",
			title: "Create a session",
			data: { type: "session_info", provider: "openai" },
		},
		{
			node: "ui",
			title: tui ? "Render the TUI" : "Start print mode",
			data: { mode },
			message: { role: "user", content: task },
			term: tui ? `› ${task}` : undefined,
		},
		{
			node: "loop",
			title: "Start the loop",
			data: { maxTurns: 50 },
			event: "runAgent",
		},
		{
			node: "provider",
			title: "Turn 1: model asks for Read",
			data: { tool: "Read", file_path: "src/tools/index.ts" },
			event: "tool_use_end",
			message: use("c1", "Read", { file_path: "src/tools/index.ts" }),
		},
		{
			node: "tool",
			title: "Read is read-only: run it at once",
			data: { output: "1\timport ...", isError: false },
			event: "tool_end",
			message: result("c1", "1\timport ..."),
			term: "[Read] ✓",
		},
		{
			node: "provider",
			title: "Turn 2: model asks for Write",
			data: { tool: "Write", file_path: "TOOLS.md" },
			event: "tool_use_end",
			message: use("c2", "Write", { file_path: "TOOLS.md", content: "15" }),
		},
		{
			node: "permission",
			title: tui ? "A dialog pauses the loop" : "A prompt pauses the loop",
			data: { answer },
			term: tui ? "┌ Allow Write: TOOLS.md ┐" : "Allow Write: TOOLS.md [y/a/n]",
		},
		...(allow
			? [
					{
						node: "tool",
						title: "Write runs",
						data: { output: written, isError: false },
						event: "tool_end",
					},
				]
			: []),
		{
			node: "loop",
			title: "Append the result",
			data: { output: written, isError: !allow },
			message: result("c2", written, !allow),
			term: `[Write] ${allow ? "✓" : "✗"}`,
		},
		{
			node: "provider",
			title: "Turn 3: model answers in text",
			data: { delta: answerText },
			event: "text_delta",
			message: {
				role: "assistant",
				content: [{ type: "text", text: answerText }],
			},
			term: answerText,
		},
		{
			node: "session",
			title: "No tool calls: save and stop",
			data: { saved: true },
			event: "agent_end",
		},
	];
}
