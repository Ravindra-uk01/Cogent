import { findModel, isKnownModel, MODELS } from "../providers/index.js";
import { ALL_TOOLS } from "../tools/index.js";
import type { Message } from "../types.js";
import { describeSessions } from "../session/store.js";

export interface ReplState {
	providerName: string;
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
			if (!arg) {
				for (const m of MODELS) console.log(`${m.id === state.model ? "*" : " "} ${m.provider}  ${m.id}`);
				break;
			}
			const provider = findModel(arg)?.provider ?? state.providerName;
			if (!isKnownModel(arg, provider)) {
				console.log(`Unknown model: ${arg}`);
				break;
			}
			state.model = arg;
			state.providerName = provider;
			console.log(`Model: ${provider}/${arg}`);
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
