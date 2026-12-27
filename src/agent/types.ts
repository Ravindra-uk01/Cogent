import type { CanUseTool } from "../permissions/types.js";
import type { Provider } from "../providers/types.js";
import type { Message, Usage } from "../types.js";

export interface AgentOptions {
	provider: Provider;
	model: string;
	system: string;
	messages: Message[];
	canUseTool?: CanUseTool; // changing tools are denied without it
	maxTokens?: number | undefined;
	maxTurns?: number;
	temperature?: number | undefined;
	contextLimit?: number | undefined; // overrides the model's context window
}

export type AgentEvent =
	| { type: "text_delta"; delta: string }
	| {
			type: "tool_start";
			id: string;
			name: string;
			input: Record<string, unknown>;
	  }
	| {
			type: "tool_end";
			id: string;
			name: string;
			result: string;
			isError: boolean;
	  }
	| { type: "turn_end"; usage: Usage }
	| { type: "agent_end"; messages: Message[]; newMessages: Message[] }
	| { type: "compacted"; summary: string; before: number; after: number };
