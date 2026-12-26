export interface ToolResult {
	output: string;
	isError: boolean;
}

export interface Tool {
	name: string;
	description: string;
	inputSchema: Record<string, unknown>;
	readOnly?: boolean; // true = changes nothing, so no permission needed
	execute(input: Record<string, unknown>): Promise<ToolResult>;
}

interface ToolSpec extends Omit<Tool, "execute"> {
	run(input: Record<string, unknown>): Promise<string>;
}

// Each tool returns a string or throws. Errors are turned into results here.
export function defineTool({ run, ...meta }: ToolSpec): Tool {
	return {
		...meta,
		async execute(input) {
			try {
				return { output: await run(input), isError: false };
			} catch (err) {
				return {
					output: `Error: ${err instanceof Error ? err.message : err}`,
					isError: true,
				};
			}
		},
	};
}

export function schema(
	properties: Record<string, unknown>,
	required: string[] = [],
) {
	return { type: "object", properties, required };
}

export const str = (description: string) => ({ type: "string", description });
export const num = (description: string) => ({ type: "number", description });
