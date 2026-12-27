import { randomUUID } from "node:crypto";
import { appendFile, mkdir, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { getTextContent, type Message } from "../types.js";
import type { Session, SessionEntry } from "./types.js";

const sessionDir = () => join(process.cwd(), ".cogent", "sessions");
const sessionPath = (id: string) => join(sessionDir(), `${id}.jsonl`);

async function append(id: string, entries: SessionEntry[]): Promise<void> {
	await mkdir(sessionDir(), { recursive: true });
	await appendFile(
		sessionPath(id),
		entries.map((e) => `${JSON.stringify(e)}\n`).join(""),
	);
}

export async function createSession(
	model: string,
	provider: string,
): Promise<Session> {
	const info = {
		id: randomUUID(),
		created_at: new Date().toISOString(),
		model,
		provider,
	};
	await append(info.id, [{ type: "session_info", ...info }]);
	return { ...info, messages: [] };
}

export async function saveMessages(
	id: string,
	messages: Message[],
): Promise<void> {
	await append(
		id,
		messages.map((message) => ({ type: "message", message })),
	);
}

export async function saveCompaction(
	id: string,
	summary: string,
	originalCount: number,
): Promise<void> {
	await append(id, [
		{ type: "compaction", summary, original_count: originalCount },
	]);
}

export async function saveClear(id: string): Promise<void> {
	await append(id, [{ type: "clear" }]);
}

export async function saveModel(
	id: string,
	model: string,
	provider: string,
): Promise<void> {
	await append(id, [{ type: "model", model, provider }]);
}

export async function loadSession(id: string): Promise<Session | null> {
	const raw = await readFile(sessionPath(id), "utf-8").catch(() => null);
	if (raw === null) return null;

	// Skip blank or half-written lines.
	const entries = raw.split("\n").flatMap((line) => {
		try {
			return [JSON.parse(line) as SessionEntry];
		} catch {
			return [];
		}
	});

	const info = entries.find((e) => e.type === "session_info");
	if (info?.type !== "session_info") return null;

	// The last /model wins, and /clear hides everything before it.
	const switched = entries.findLast((e) => e.type === "model");
	const kept = entries.slice(
		entries.findLastIndex((e) => e.type === "clear") + 1,
	);

	return {
		id: info.id,
		created_at: info.created_at,
		model: switched?.model ?? info.model,
		provider: switched?.provider ?? info.provider ?? "openai", // older sessions have none
		messages: kept.flatMap((e) => (e.type === "message" ? [e.message] : [])),
	};
}

export async function describeSessions(): Promise<string> {
	const files = await readdir(sessionDir()).catch(() => []);
	const loaded = await Promise.all(
		files.map((f) => loadSession(f.replace(".jsonl", ""))),
	);

	const lines = loaded
		.filter((s) => s !== null)
		.sort((a, b) => b.created_at.localeCompare(a.created_at))
		.map((s) => {
			const first = getTextContent(s.messages[0]?.content ?? "(empty)").slice(
				0,
				60,
			);
			return `${s.id}\n  ${new Date(s.created_at).toLocaleString()} · ${s.messages.length} messages · ${first}`;
		});

	return lines.join("\n") || "No saved sessions yet.";
}
