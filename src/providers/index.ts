import { createAnthropicProvider } from "./anthropic.js";
import { friendlyError } from "./errors.js";
import { createGeminiProvider } from "./gemini.js";
import { createOpenAIProvider } from "./openai.js";
import type { ModelInfo, Provider } from "./types.js";

const model = (
	provider: string,
	id: string,
	contextWindow: number,
): ModelInfo => ({
	provider,
	id,
	name: id,
	contextWindow,
	maxOutputTokens: 8192,
});

// The first model listed for a provider is its default.
export const MODELS: ModelInfo[] = [
	model("openai", "gpt-4.1-mini", 1_047_576),
	model("openai", "gpt-4.1", 1_047_576),
	model("anthropic", "claude-sonnet-5", 1_000_000),
	model("anthropic", "claude-haiku-4-5", 200_000),
	model("gemini", "gemini-2.5-flash", 1_048_576),
	model("gemini", "gemini-2.5-pro", 1_048_576),
	model("groq", "openai/gpt-oss-120b", 131_072),
	model("groq", "openai/gpt-oss-20b", 131_072),
];

const PROVIDERS: Record<
	string,
	{ env: string; create(key: string): Provider }
> = {
	openai: { env: "OPENAI_API_KEY", create: (k) => createOpenAIProvider(k) },
	anthropic: { env: "ANTHROPIC_API_KEY", create: createAnthropicProvider },
	gemini: { env: "GEMINI_API_KEY", create: createGeminiProvider },
	groq: {
		env: "GROQ_API_KEY",
		create: (k) =>
			createOpenAIProvider(k, "groq", "https://api.groq.com/openai/v1"),
	},
};

export const findModel = (id?: string) => MODELS.find((m) => m.id === id);

export const isKnownModel = (id: string, provider: string) =>
	provider === "openai" || findModel(id)?.provider === provider;

export function defaultModel(provider: string): string {
	if (provider === "openai" && process.env.OPENAI_CHAT_MODEL)
		return process.env.OPENAI_CHAT_MODEL;
	return MODELS.find((m) => m.provider === provider)?.id ?? "";
}

export function createProvider(name: string): Provider {
	const entry = PROVIDERS[name];
	if (!entry) throw new Error(`Unknown provider: ${name}`);
	const key = process.env[entry.env];
	if (!key) throw new Error(`Missing ${entry.env}`);
	const provider = entry.create(key);

	return {
		name,
		async *complete(options) {
			try {
				yield* provider.complete(options);
			} catch (err) {
				throw new Error(friendlyError(err, name, options.model));
			}
		},
	};
}
