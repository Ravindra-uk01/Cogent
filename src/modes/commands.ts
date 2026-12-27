import {
	compactMessages,
	estimateTokens,
	getContextLimit,
} from "../agent/compaction.js";
import {
	createProvider,
	findModel,
	isKnownModel,
	MODELS,
} from "../providers/index.js";
import {
	describeSessions,
	saveClear,
	saveCompaction,
	saveModel,
} from "../session/store.js";
import { ALL_TOOLS } from "../tools/index.js";
import type { Message } from "../types.js";

export interface ReplState {
	providerName: string;
	model: string;
	messages: Message[];
	sessionId: string;
	contextLimit?: number | undefined;
}

const HELP = `/model [id]  Show or switch the model
/tools       List tools
/clear       Forget the conversation
/context     Show how full the context window is
/compact     Summarize older messages now
/help        Show this help
/sessions    List saved sessions
/session     Show this session's id
/exit        Quit`;

export async function runCommand(
	line: string,
	state: ReplState,
	log: (text: string) => void = console.log, // the full interface collects the output instead
): Promise<boolean> {
	const [name, arg] = line.slice(1).split(/\s+/);

	switch (name) {
		case "exit":
		case "quit":
			return true;
		case "help":
			log(HELP);
			break;
		case "model": {
			if (!arg) {
				for (const m of MODELS)
					log(`${m.id === state.model ? "*" : " "} ${m.provider}  ${m.id}`);
				break;
			}
			const provider = findModel(arg)?.provider ?? state.providerName;
			if (!isKnownModel(arg, provider)) {
				log(`Unknown model: ${arg}`);
				break;
			}
			state.model = arg;
			state.providerName = provider;
			await saveModel(state.sessionId, arg, provider);
			log(`Model: ${provider}/${arg}`);
			break;
		}
		case "tools":
			for (const t of ALL_TOOLS)
				log(`${t.name}${t.readOnly ? "" : " (asks permission)"}`);
			break;
		case "clear":
			state.messages = [];
			await saveClear(state.sessionId);
			log("Conversation cleared.");
			break;
		case "context": {
			const used = estimateTokens(state.messages);
			const limit = getContextLimit(state.model, state.contextLimit);
			const percent = limit
				? ` (${Math.round((used / limit) * 100)}% of ${limit})`
				: "";
			log(`~${used} tokens${percent}, ${state.messages.length} messages`);
			break;
		}
		case "compact": {
			const result = await compactMessages(
				state.messages,
				createProvider(state.providerName),
				state.model,
			);
			if (!result) {
				log("Nothing to compact yet.");
				break;
			}
			await saveCompaction(
				state.sessionId,
				result.summary,
				state.messages.length,
			);
			log(
				`${state.messages.length} -> ${result.messages.length} messages\n${result.summary}`,
			);
			state.messages = result.messages;
			break;
		}
		case "sessions":
			log(await describeSessions());
			break;
		case "session":
			log(`Resume with: --session ${state.sessionId}`);
			break;
		default:
			log(`Unknown command: /${name} (try /help)`);
	}
	return false;
}
