export interface Settings {
	model?: string;
	maxTokens?: number; // longest reply, default 8192
	temperature?: number; // randomness of replies
	systemPromptExtra?: string; // your own standing instructions
}
