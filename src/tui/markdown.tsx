// biome-ignore-all lint/suspicious/noArrayIndexKey: lines and parts never reorder
import { Box, Text } from "ink";
import { theme } from "./theme.js";

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g;

function inline(text: string) {
	return text.split(INLINE).map((part, i) => {
		if (/^\*\*.+\*\*$/.test(part))
			return (
				<Text key={i} bold>
					{part.slice(2, -2)}
				</Text>
			);
		if (/^`.+`$/.test(part))
			return (
				<Text key={i} color={theme.tool}>
					{part.slice(1, -1)}
				</Text>
			);
		if (/^\*.+\*$/.test(part))
			return (
				<Text key={i} italic>
					{part.slice(1, -1)}
				</Text>
			);
		return part;
	});
}

export function Markdown({ text }: { text: string }) {
	let inCode = false;
	const rows = text.split("\n").map((line, i) => {
		if (line.trim().startsWith("```")) {
			inCode = !inCode;
			return null;
		}
		if (inCode) return <Text key={i} color={theme.tool}>{`  ${line}`}</Text>;

		const heading = line.match(/^#{1,6}\s+(.*)/);
		if (heading)
			return (
				<Text key={i} bold color={theme.accent}>
					{inline(heading[1] ?? "")}
				</Text>
			);
		if (/^\s*([-*_])\1{2,}\s*$/.test(line))
			return (
				<Text key={i} color={theme.muted}>
					{"─".repeat(40)}
				</Text>
			);

		const bullet = line.match(/^(\s*)[-*+]\s+(.*)/);
		if (bullet)
			return (
				<Text key={i}>
					{`${bullet[1]}• `}
					{inline(bullet[2] ?? "")}
				</Text>
			);

		return <Text key={i}>{line ? inline(line) : " "}</Text>;
	});

	return <Box flexDirection="column">{rows}</Box>;
}
