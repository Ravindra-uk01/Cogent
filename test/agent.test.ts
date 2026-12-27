import { expect, test } from "vitest";
import { runAgent } from "../src/agent/loop.js";
import type { Provider, StreamEvent } from "../src/providers/types.js";

const end: StreamEvent = {
	type: "message_end",
	stop_reason: "end_turn",
	usage: { input_tokens: 0, output_tokens: 0 },
};

function fake(...turns: StreamEvent[][]): Provider {
	let turn = 0;
	return {
		name: "fake",
		async *complete() {
			yield* turns[turn++] ?? [{ type: "text_delta", delta: "done" }, end];
		},
	};
}

const call = (name: string, json: string): StreamEvent[] => [
	{ type: "tool_use_start", id: "1", name },
	{ type: "tool_use_input_delta", id: "1", delta: json },
	{ type: "tool_use_end", id: "1" },
	end,
];

async function results(provider: Provider) {
	const found: { result: string; isError: boolean }[] = [];
	const messages = [{ role: "user" as const, content: "go" }];
	for await (const event of runAgent({
		provider,
		model: "m",
		system: "",
		messages,
	})) {
		if (event.type === "tool_end") found.push(event);
	}
	return found;
}

test("runs a read-only tool without asking", async () => {
	const [r] = await results(fake(call("Ls", "{}")));
	expect(r?.isError).toBe(false);
});

test("denies a changing tool by default", async () => {
	const [r] = await results(fake(call("Bash", '{"command":"echo no"}')));
	expect(r?.result).toContain("denied");
});

test("reports bad JSON and unknown tools instead of crashing", async () => {
	expect((await results(fake(call("Ls", "{oops"))))[0]?.result).toContain(
		"not valid JSON",
	);
	expect((await results(fake(call("Nope", "{}"))))[0]?.result).toContain(
		"Unknown tool",
	);
});

test("warns when a reply is cut off", async () => {
	const cut: StreamEvent = { ...end, stop_reason: "max_tokens" };
	const provider = fake([{ type: "text_delta", delta: "half a repl" }, cut]);
	let output = "";
	for await (const event of runAgent({
		provider,
		model: "m",
		system: "",
		messages: [],
	})) {
		if (event.type === "text_delta") output += event.delta;
	}
	expect(output).toContain("cut off at max_tokens");
});
