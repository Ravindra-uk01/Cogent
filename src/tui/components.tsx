import { Box, Text } from "ink";
import { Markdown } from "./markdown.js";
import { theme } from "./theme.js";

export type DraftItem =
	| { kind: "user"; text: string }
	| { kind: "assistant"; text: string }
	| { kind: "notice"; text: string; error?: boolean }
	| {
			kind: "tool";
			name: string;
			summary: string;
			result: string;
			isError: boolean;
	  };

export type Item = DraftItem & { id: number };

function preview(result: string): string {
	const lines = result.split("\n");
	const first = (lines.find((l) => l.trim()) ?? "")
		.replace(/^\s*\d+\t/, "")
		.slice(0, 90);
	return lines.length > 1 ? `${first}  +${lines.length - 1} lines` : first;
}

export function Row({ item }: { item: Item }) {
	return (
		<Box flexDirection="column" marginTop={1}>
			{item.kind === "user" && (
				<Text color={theme.user}>{`› ${item.text}`}</Text>
			)}
			{item.kind === "assistant" && <Markdown text={item.text} />}
			{item.kind === "notice" && (
				<Text color={item.error ? theme.error : theme.muted}>{item.text}</Text>
			)}
			{item.kind === "tool" && (
				<>
					<Text color={theme.tool}>{`⏺ ${item.name}  ${item.summary}`}</Text>
					<Text color={item.isError ? theme.error : theme.muted}>
						{`  ${item.isError ? "✗" : "✓"} ${preview(item.result)}`}
					</Text>
				</>
			)}
		</Box>
	);
}

export const CHOICES = ["Yes, once", "Yes, always for this tool", "No"];

export function PermissionDialog({
	text,
	selected,
}: {
	text: string;
	selected: number;
}) {
	return (
		<Box
			flexDirection="column"
			borderStyle="round"
			borderColor={theme.warn}
			paddingX={1}
			marginTop={1}
		>
			<Text color={theme.warn} bold>
				{text}
			</Text>
			{CHOICES.map((label, i) => (
				<Text key={label} color={i === selected ? theme.accent : theme.muted}>
					{`${i === selected ? "❯" : " "} ${label}`}
				</Text>
			))}
			<Text color={theme.muted}>↑↓ move · enter confirm · esc deny</Text>
		</Box>
	);
}

export function InputBox({ value, busy }: { value: string; busy: boolean }) {
	return (
		<Box
			borderStyle="round"
			borderColor={busy ? theme.muted : theme.accent}
			paddingX={1}
			marginTop={1}
		>
			<Text>{`› ${value}${busy ? "" : "▏"}`}</Text>
		</Box>
	);
}
