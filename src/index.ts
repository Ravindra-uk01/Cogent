#!/usr/bin/env node
import { main } from "./main.js";

main(process.argv.slice(2)).catch((err) => {
	console.error("Fatal error:", err instanceof Error ? err.message : err);
	process.exitCode = 1; // exits once open handles close
});
