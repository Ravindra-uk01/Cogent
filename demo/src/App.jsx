import { useEffect, useState } from "react";
import { FlowPage } from "./FlowPage.jsx";
import { StreamPage } from "./StreamPage.jsx";
import { buildSteps } from "./scenario.js";
import { buildTicks } from "./stream.js";

export function App() {
	const [start] = useState(() => location.hash.slice(1).split("/"));
	const [page, setPage] = useState(start[0] || "flow");
	const [mode, setMode] = useState(start[1] || "print");
	const [answer, setAnswer] = useState(start[2] || "allow");
	const [step, setStep] = useState(Number(start[3]) || 0);
	const [playing, setPlaying] = useState(false);

	const items = page === "flow" ? buildSteps(mode, answer) : buildTicks(answer);
	const last = items.length - 1;
	const index = Math.min(step, last);
	const go = (n) => setStep(Math.max(0, Math.min(last, n)));

	useEffect(() => {
		history.replaceState(null, "", `#${page}/${mode}/${answer}/${index}`);
	}, [page, mode, answer, index]);

	useEffect(() => {
		if (!playing) return;
		if (index >= last) return setPlaying(false);
		const timer = setTimeout(() => setStep(index + 1), 1200);
		return () => clearTimeout(timer);
	}, [playing, index, last]);

	useEffect(() => {
		const onKey = (e) => {
			if (e.key === " ") setPlaying((p) => !p);
			else if (e.key === "ArrowRight") go(index + 1);
			else if (e.key === "ArrowLeft") go(index - 1);
			else if (e.key === "Home") go(0);
			else return;
			e.preventDefault();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	});

	return (
		<div className="app">
			<header>
				<button
					type="button"
					onClick={() => {
						setPage(page === "flow" ? "stream" : "flow");
						setStep(0);
					}}
				>
					page: {page}
				</button>
				<button
					type="button"
					onClick={() => setMode(mode === "print" ? "tui" : "print")}
				>
					mode: {mode}
				</button>
				<button
					type="button"
					onClick={() => setAnswer(answer === "allow" ? "deny" : "allow")}
				>
					Write: {answer}
				</button>
				<button type="button" onClick={() => setPlaying(!playing)}>
					{playing ? "pause" : "play"}
				</button>
				<input
					type="range"
					aria-label="step"
					min="0"
					max={last}
					value={index}
					onChange={(e) => go(Number(e.target.value))}
				/>
				<span>
					{index + 1} / {items.length}
				</span>
			</header>
			{page === "flow" ? (
				<FlowPage steps={items} index={index} />
			) : (
				<StreamPage ticks={items} index={index} />
			)}
		</div>
	);
}
