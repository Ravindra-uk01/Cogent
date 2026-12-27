import { useState } from "react";

export function useWidth() {
	const [width, setWidth] = useState(
		() => Number(localStorage.getItem("width")) || 430,
	);
	const save = (w) => {
		const next = Math.max(260, Math.min(800, w));
		localStorage.setItem("width", next);
		setWidth(next);
	};
	return [width, save];
}

export function Resizer({ onResize }) {
	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: a mouse-only drag handle
		<div
			className="resizer"
			onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
			onPointerMove={(e) =>
				e.buttons === 1 && onResize(window.innerWidth - e.clientX)
			}
			onDoubleClick={() => onResize(430)}
		/>
	);
}
