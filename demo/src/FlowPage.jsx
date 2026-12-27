import { useState } from "react";
import { Resizer, useWidth } from "./Resizer.jsx";
import { EDGES, NODES } from "./scenario.js";

function Canvas({ seen, active }) {
	const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
	return (
		<svg
			role="img"
			aria-label="dataflow graph"
			onPointerMove={(e) =>
				e.buttons === 1 &&
				setView((v) => ({ ...v, x: v.x + e.movementX, y: v.y + e.movementY }))
			}
			onWheel={(e) =>
				setView((v) => ({
					...v,
					zoom: Math.max(0.4, Math.min(2.5, v.zoom - e.deltaY / 1000)),
				}))
			}
		>
			<g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
				{EDGES.map(([a, b]) => (
					<line
						key={a + b}
						x1={NODES[a][1] + 85}
						y1={NODES[a][2] + 25}
						x2={NODES[b][1] + 85}
						y2={NODES[b][2] + 25}
						className={seen.has(a) && seen.has(b) ? "lit" : ""}
					/>
				))}
				{Object.entries(NODES).map(([id, [label, x, y]]) => (
					<g
						key={id}
						className={
							id === active ? "node active" : seen.has(id) ? "node lit" : "node"
						}
					>
						<rect x={x} y={y} width="170" height="50" rx="8" />
						<text x={x + 85} y={y + 30}>
							{label}
						</text>
					</g>
				))}
			</g>
		</svg>
	);
}

export function FlowPage({ steps, index }) {
	const [width, setWidth] = useWidth();
	const [tab, setTab] = useState("payload");
	const done = steps.slice(0, index + 1);
	const step = steps[index];
	const tabs = {
		payload: step.data,
		messages: done.flatMap((s) => (s.message ? [s.message] : [])),
		events: done.flatMap((s) => (s.event ? [s.event] : [])),
	};

	return (
		<main>
			<section>
				<Canvas seen={new Set(done.map((s) => s.node))} active={step.node} />
				<pre className="terminal">
					{done.flatMap((s) => (s.term ? [s.term] : [])).join("\n")}
				</pre>
			</section>
			<Resizer onResize={setWidth} />
			<aside style={{ width }}>
				<h3>{step.title}</h3>
				{Object.keys(tabs).map((name) => (
					<button
						type="button"
						key={name}
						className={name === tab ? "on" : ""}
						onClick={() => setTab(name)}
					>
						{name}
					</button>
				))}
				<pre>{JSON.stringify(tabs[tab], null, 2)}</pre>
			</aside>
		</main>
	);
}
