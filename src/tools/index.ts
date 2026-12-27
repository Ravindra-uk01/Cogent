import type { ToolDefinition } from "../providers/types.js";
import { bashTool } from "./bash.js";
import { editTool } from "./edit.js";
import { findTool } from "./find.js";
import { GIT_TOOLS } from "./git.js";
import { grepTool } from "./grep.js";
import { lsTool } from "./ls.js";
import { readTool } from "./read.js";
import type { Tool } from "./types.js";
import { writeTool } from "./write.js";

export type { Tool, ToolResult } from "./types.js";

export const ALL_TOOLS: Tool[] = [
	readTool,
	writeTool,
	editTool,
	bashTool,
	lsTool,
	findTool,
	grepTool,
	...GIT_TOOLS,
];

export function getTool(name: string): Tool | undefined {
	return ALL_TOOLS.find((t) => t.name === name);
}

// The shape provider.complete() expects
export function toToolDefinitions(list: Tool[] = ALL_TOOLS): ToolDefinition[] {
	return list.map((t) => ({
		name: t.name,
		description: t.description,
		input_schema: t.inputSchema,
	}));
}
