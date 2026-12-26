import { expect, test } from "vitest";
import { createPromptPermission } from "../src/permissions/prompt.js";

test("no denies, yes allows once, always is remembered", async () => {
	const answers = ["", "y", "a"];
	const canUseTool = createPromptPermission({
		question: async () => answers.shift() ?? "",
	});
	const ask = async () =>
		(await canUseTool("Bash", { command: "ls" })).behavior;

	expect(await ask()).toBe("deny");
	expect(await ask()).toBe("allow");
	expect(await ask()).toBe("allow"); // answers "a"
	expect(await ask()).toBe("allow"); // no question this time
});
