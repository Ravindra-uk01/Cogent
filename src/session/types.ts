import type { Message } from "../types.js";

export interface Session {
	id: string;
	created_at: string;
	model: string;
	provider: string;
	messages: Message[];
}

export type SessionEntry =
	| ({ type: "session_info" } & Omit<Session, "messages">)
	| { type: "message"; message: Message }
	| { type: "compaction"; summary: string; original_count: number };