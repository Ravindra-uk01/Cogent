import { Box, Static, Text, useApp, useInput } from "ink";
import { useEffect, useRef, useState } from "react";
import { estimateTokens, getContextLimit } from "../agent/compaction.js";
import { runAgent } from "../agent/loop.js";
import type { AgentOptions } from "../agent/types.js";
import { type ReplState, runCommand } from "../modes/commands.js";
import { describe } from "../permissions/prompt.js";
import type { CanUseTool } from "../permissions/types.js";
import { createProvider } from "../providers/index.js";
import { saveCompaction, saveMessages } from "../session/store.js";
import type { Message } from "../types.js";
import {
	CHOICES,
	type DraftItem,
	InputBox,
	type Item,
	PermissionDialog,
	Row,
} from "./components.js";
import { Markdown } from "./markdown.js";
import { SPINNER, theme } from "./theme.js";
import { pickVerb } from "./verbs.js";

const THINKING = "thinking"; // shown as a changing word
const VERB_INTERVAL_MS = 3000;

interface Props {
	agent: Pick<
		AgentOptions,
		"system" | "maxTokens" | "temperature" | "contextLimit"
	>;
	state: ReplState;
	yolo: boolean;
}

interface Pending {
	text: string;
	resolve(choice: number): void;
}

export function App({ agent, state: initial, yolo }: Props) {
	const { exit } = useApp();
	const state = useRef(initial);
	const nextId = useRef(0);
	const alwaysAllowed = useRef(new Set<string>());

	const [items, setItems] = useState<Item[]>([]);
	const [input, setInput] = useState("");
	const [streaming, setStreaming] = useState("");
	const [activity, setActivity] = useState(""); // empty = idle
	const [frame, setFrame] = useState(0);
	const [verb, setVerb] = useState(pickVerb);
	const [pending, setPending] = useState<Pending | null>(null);
	const [selected, setSelected] = useState(0);
	const [cleared, setCleared] = useState(0); // a new key resets <Static>
	const busy = activity !== "";

	useEffect(() => {
		if (!busy) return;
		const timer = setInterval(
			() => setFrame((f) => (f + 1) % SPINNER.length),
			80,
		);
		return () => clearInterval(timer);
	}, [busy]);

	useEffect(() => {
		if (!busy) return;
		setVerb(pickVerb);
		const timer = setInterval(() => setVerb(pickVerb), VERB_INTERVAL_MS);
		return () => clearInterval(timer);
	}, [busy]);

	const push = (item: DraftItem) => {
		const id = nextId.current++;
		setItems((previous) => [...previous, { ...item, id }]);
	};

	const canUseTool: CanUseTool = async (name, toolInput) => {
		if (yolo || alwaysAllowed.current.has(name)) return { behavior: "allow" };

		setSelected(0);
		const choice = await new Promise<number>((resolve) =>
			setPending({
				text: `Allow ${name}: ${describe(name, toolInput)}`,
				resolve,
			}),
		);
		setPending(null);

		if (choice === 1) alwaysAllowed.current.add(name);
		if (choice < 2) return { behavior: "allow" };
		return {
			behavior: "deny",
			message: `The user denied ${name}. Do not retry; ask what they want instead.`,
		};
	};

	async function runTurn(text: string) {
		const { model, providerName, messages, sessionId } = state.current;
		const userMessage: Message = { role: "user", content: text };
		const summaries = new Map<string, string>();
		let reply = "";

		const flush = () => {
			if (reply.trim()) push({ kind: "assistant", text: reply.trim() });
			reply = "";
			setStreaming("");
		};

		for await (const event of runAgent({
			...agent,
			model,
			provider: createProvider(providerName),
			messages: [...messages, userMessage],
			canUseTool,
		})) {
			if (event.type === "text_delta") {
				reply += event.delta;
				setStreaming(reply);
			} else if (event.type === "tool_start") {
				flush();
				const summary = describe(event.name, event.input);
				summaries.set(event.id, summary);
				setActivity(`${event.name} ${summary}`);
			} else if (event.type === "tool_end") {
				push({
					kind: "tool",
					name: event.name,
					summary: summaries.get(event.id) ?? "",
					result: event.result,
					isError: event.isError,
				});
				setActivity(THINKING);
			} else if (event.type === "compacted") {
				push({
					kind: "notice",
					text: `Compacted: ${event.before} -> ${event.after} messages`,
				});
				await saveCompaction(sessionId, event.summary, event.before);
			} else if (event.type === "agent_end") {
				state.current.messages = event.messages;
				await saveMessages(sessionId, [userMessage, ...event.newMessages]);
			}
		}
		flush();
	}

	async function submit(text: string) {
		setInput("");
		push({ kind: "user", text });
		setActivity(THINKING);
		try {
			if (!text.startsWith("/")) return await runTurn(text);

			const output: string[] = [];
			const quit = await runCommand(text, state.current, (line) =>
				output.push(line),
			);
			if (quit) return exit();
			if (text === "/clear") {
				setItems([]);
				setCleared((n) => n + 1);
			}
			push({ kind: "notice", text: output.join("\n") });
		} catch (err) {
			push({
				kind: "notice",
				text: err instanceof Error ? err.message : String(err),
				error: true,
			});
		} finally {
			setStreaming("");
			setActivity("");
		}
	}

	useInput((char, key) => {
		if (pending) {
			if (key.upArrow)
				setSelected((s) => (s + CHOICES.length - 1) % CHOICES.length);
			else if (key.downArrow) setSelected((s) => (s + 1) % CHOICES.length);
			else if (key.escape) pending.resolve(2);
			else if (key.return) pending.resolve(selected);
			return;
		}
		if (busy) return;

		if (key.return) {
			if (input.trim()) void submit(input.trim());
		} else if (key.backspace || key.delete) setInput((v) => v.slice(0, -1));
		else if (char && !key.ctrl && !key.meta) setInput((v) => v + char);
	});

	const limit = getContextLimit(
		state.current.model,
		state.current.contextLimit,
	);
	const used = estimateTokens(state.current.messages);

	return (
		<Box flexDirection="column">
			<Static key={cleared} items={items}>
				{(item) => <Row key={item.id} item={item} />}
			</Static>

			{streaming && <Markdown text={streaming} />}
			{busy && !pending && (
				<Text
					color={theme.accent}
				>{`${SPINNER[frame]} ${activity === THINKING ? `${verb}…` : activity}`}</Text>
			)}

			{pending ? (
				<PermissionDialog text={pending.text} selected={selected} />
			) : (
				<InputBox value={input} busy={busy} />
			)}
			<Text color={theme.muted}>
				{`${state.current.providerName}/${state.current.model}`}
				{limit ? ` · context ${Math.round((used / limit) * 100)}%` : ""} · /help
			</Text>
		</Box>
	);
}
