import { MODELS } from "../providers/index.js";
import { ALL_TOOLS } from "../tools/index.js";
import type { Message } from "../types.js";
import { describeSessions } from "../session/store.js";

export interface ReplState {
	model: string;
	messages: Message[];
	sessionId: string;
}

const HELP = `/model [id]  Show or switch the model
/tools       List tools
/clear       Forget the conversation
/help        Show this help
/sessions    List saved sessions
/session     Show this session's id
/exit        Quit`;

export async function runCommand(line: string, state: ReplState): Promise<boolean> {
	const [name, arg] = line.slice(1).split(/\s+/);

	switch (name) {
		case "exit":
		case "quit":
			return true;
		case "help":
			console.log(HELP);
			break;
		case "model": {
			// Only OpenAI is implemented. Ids not in the list are allowed through.
			const known = MODELS.find((m) => m.id === arg);
			if (known && known.provider !== "openai") {
				console.log(`${known.provider} models are not supported yet.`);
			} else if (arg) {
				state.model = arg;
			}
			console.log(`Model: ${state.model}`);
			break;
		}
		case "tools":
			for (const t of ALL_TOOLS)
				console.log(`${t.name}${t.readOnly ? "" : " (asks permission)"}`);
			break;
		case "clear":
			state.messages = [];
			console.log("Conversation cleared.");
			break;
		case "sessions":
			console.log(await describeSessions());
			break;
		case "session":
			console.log(`Resume with: --session ${state.sessionId}`);
			break;
		default:
			console.log(`Unknown command: /${name} (try /help)`);
	}
	return false;
}
