import { foldTo } from "./stream.js";

export function StreamPage({ ticks, index }) {
	const { blocks, pending, agent } = foldTo(ticks, index);
	const lanes = {
		"1. API chunk": ticks[index].chunk ?? null,
		"2. StreamEvent": ticks[index].stream ?? [],
		"3. Loop variables": { blocks, pending },
		"4. AgentEvent": ticks[index].agent ?? [],
	};
	// The transcript uses only lane 4, just like the real interface.
	const screen = agent
		.map((e) => {
			if (e.type === "text_delta") return e.delta;
			if (e.type === "tool_end")
				return `[${e.name}] ${e.isError ? "✗" : "✓"} ${e.result}\n`;
			return "";
		})
		.join("");

	return (
		<div className="stream">
			<div className="lanes">
				{Object.entries(lanes).map(([title, value]) => (
					<div key={title}>
						<h3>{title}</h3>
						<pre>{JSON.stringify(value, null, 2)}</pre>
					</div>
				))}
			</div>
			<pre className="terminal">{screen}</pre>
		</div>
	);
}
