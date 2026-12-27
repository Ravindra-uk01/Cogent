import { expect, test } from "vitest";
import { compactMessages } from "../src/agent/compaction.js";
import type { Provider } from "../src/providers/types.js";
import type { Message } from "../src/types.js";

const fake: Provider = {
	name: "fake",
	async *complete() {
		yield { type: "text_delta", delta: "short summary" };
	},
};

test("keeps a tool result with its call", async () => {
	const messages: Message[] = Array.from({ length: 10 }, (_, i) => ({
		role: "user",
		content: `m${i}`,
	}));
	messages[3] = {
		role: "assistant",
		content: [{ type: "tool_use", id: "1", name: "Ls", input: {} }],
	};
	messages[4] = {
		role: "user",
		content: [{ type: "tool_result", tool_use_id: "1", content: "a.txt" }],
	};

	const result = await compactMessages(messages, fake, "any");

	expect(result?.messages).toHaveLength(8); // summary + messages 3 to 9
	expect(result?.messages[1]).toBe(messages[3]);
});
