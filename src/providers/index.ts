import type { ModelInfo } from "./types.js";

// All supported models — add more here as needed
export const MODELS: ModelInfo[] = [
	// Anthropic
	{
		id: "claude-sonnet-5",
		name: "Claude Sonnet 5",
		provider: "anthropic",
		contextWindow: 1_000_000,
		maxOutputTokens: 128_000,
	},
	{
		id: "claude-haiku-4-5",
		name: "Claude Haiku 4.5",
		provider: "anthropic",
		contextWindow: 200_000,
		maxOutputTokens: 64_000,
	},
	// Gemini
	{
		id: "gemini-2.5-pro",
		name: "Gemini 2.5 Pro",
		provider: "gemini",
		contextWindow: 1_048_576,
		maxOutputTokens: 65536,
	},
	{
		id: "gemini-2.5-flash",
		name: "Gemini 2.5 Flash",
		provider: "gemini",
		contextWindow: 1_048_576,
		maxOutputTokens: 65536,
	},
	{
		id: "gemini-2.0-flash",
		name: "Gemini 2.0 Flash",
		provider: "gemini",
		contextWindow: 1_048_576,
		maxOutputTokens: 8192,
	},
	// OpenAI. The provider also accepts any other id the key can reach (see
	// isKnownModel); these are listed so their context windows are known.
	{
		id: "gpt-4.1",
		name: "GPT-4.1",
		provider: "openai",
		contextWindow: 1_047_576,
		maxOutputTokens: 32768,
	},
	{
		id: "gpt-4.1-mini",
		name: "GPT-4.1 mini",
		provider: "openai",
		contextWindow: 1_047_576,
		maxOutputTokens: 32768,
	},
	{
		id: "gpt-4o",
		name: "GPT-4o",
		provider: "openai",
		contextWindow: 128_000,
		maxOutputTokens: 16384,
	},
	{
		id: "gpt-4o-mini",
		name: "GPT-4o mini",
		provider: "openai",
		contextWindow: 128_000,
		maxOutputTokens: 16384,
	},
	// Groq. The llama-3.x and kimi ids Groq hosted through 2025 have been retired;
	// these are what /v1/models actually serves.
	{
		id: "openai/gpt-oss-120b",
		name: "GPT-OSS 120B",
		provider: "groq",
		contextWindow: 131_072,
		maxOutputTokens: 65536,
	},
	{
		id: "openai/gpt-oss-20b",
		name: "GPT-OSS 20B",
		provider: "groq",
		contextWindow: 131_072,
		maxOutputTokens: 65536,
	},
	{
		id: "qwen/qwen3.8-27b",
		name: "Qwen3.8 27B",
		provider: "groq",
		contextWindow: 131_042,
		maxOutputTokens: 16384,
	},
	{
		id: "qwen/qwen3.6-27b",
		name: "Qwen3.6 27B",
		provider: "groq",
		contextWindow: 131_072,
		maxOutputTokens: 16384,
	},
	{
		id: "groq/compound",
		name: "Compound",
		provider: "groq",
		contextWindow: 131_072,
		maxOutputTokens: 8192,
	},
	{
		id: "groq/compound-mini",
		name: "Compound Mini",
		provider: "groq",
		contextWindow: 131_072,
		maxOutputTokens: 8192,
	},
];
