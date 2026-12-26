import type { Tool } from "../tools/types.js";

// Asked before any tool that is not readOnly. false = don't run it.
export type CanUseTool = (
	tool: Tool,
	input: Record<string, unknown>,
) => Promise<boolean>;

export const allowAll: CanUseTool = async () => true;
export const denyAll: CanUseTool = async () => false;
