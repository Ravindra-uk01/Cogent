import { render } from "ink";
import type { ReplState } from "../modes/commands.js";
import type { Options } from "../modes/interactive.js";
import { App } from "./App.js";

export async function runTui({
	yolo,
	session,
	providerName,
	...agent
}: Options): Promise<void> {
	const state: ReplState = {
		providerName,
		model: agent.model,
		messages: session.messages,
		sessionId: session.id,
		contextLimit: agent.contextLimit,
	};
	console.log(`\n  cogent · session ${session.id.slice(0, 8)}`);

	const app = render(<App agent={agent} state={state} yolo={yolo} />);
	await app.waitUntilExit();
	console.log(`\nResume with: --session ${session.id}`);
	process.exit(0); // stops any turn still running
}
