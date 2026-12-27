function toolTurn(id, name, input, result, isError) {
	const json = JSON.stringify(input);
	const half = Math.ceil(json.length / 2);
	const delta = (part) => ({
		chunk: { tool_calls: [{ index: 0, function: { arguments: part } }] },
		stream: [{ type: "tool_use_input_delta", id, delta: part }],
	});
	return [
		{
			newTurn: true,
			chunk: { tool_calls: [{ index: 0, id, function: { name } }] },
			stream: [{ type: "tool_use_start", id, name }],
		},
		delta(json.slice(0, half)),
		delta(json.slice(half)),
		{
			chunk: { finish_reason: "tool_calls" },
			stream: [{ type: "tool_use_end", id }, { type: "message_end" }],
		},
		{ agent: [{ type: "tool_start", id, name }] },
		{ agent: [{ type: "tool_end", id, name, result, isError }] },
		{ agent: [{ type: "turn_end" }] },
	];
}

export function buildTicks(answer) {
	const allow = answer === "allow";
	const words = allow
		? ["I wrote ", "the count."]
		: ["You declined, ", "so no file."];
	return [
		...toolTurn(
			"c1",
			"Read",
			{ file_path: "src/tools/index.ts" },
			"file contents",
			false,
		),
		...toolTurn(
			"c2",
			"Write",
			{ file_path: "TOOLS.md" },
			allow ? "File written" : "Denied",
			!allow,
		),
		...words.map((text, i) => ({
			newTurn: i === 0,
			chunk: { content: text },
			stream: [{ type: "text_delta", delta: text }],
			agent: [{ type: "text_delta", delta: text }],
		})),
		{
			chunk: { finish_reason: "stop" },
			stream: [{ type: "message_end" }],
			agent: [{ type: "turn_end" }, { type: "agent_end" }],
		},
	];
}

export function foldTo(ticks, index) {
	let blocks = [];
	let pending = {};
	const agent = [];
	for (const tick of ticks.slice(0, index + 1)) {
		if (tick.newTurn) [blocks, pending] = [[], {}];
		for (const e of tick.stream ?? []) {
			if (e.type === "text_delta") {
				const last = blocks.at(-1);
				if (last?.type === "text")
					blocks = [
						...blocks.slice(0, -1),
						{ type: "text", text: last.text + e.delta },
					];
				else blocks = [...blocks, { type: "text", text: e.delta }];
			}
			if (e.type === "tool_use_start")
				pending = { ...pending, [e.id]: { name: e.name, json: "" } };
			if (e.type === "tool_use_input_delta")
				pending = {
					...pending,
					[e.id]: { ...pending[e.id], json: pending[e.id].json + e.delta },
				};
			if (e.type === "tool_use_end")
				blocks = [
					...blocks,
					{
						type: "tool_use",
						name: pending[e.id].name,
						input: JSON.parse(pending[e.id].json),
					},
				];
		}
		agent.push(...(tick.agent ?? []));
	}
	return { blocks, pending, agent };
}
