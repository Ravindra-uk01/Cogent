import { parseArgs as parse } from "node:util";

export interface CliArgs {
	print: boolean;
	yolo: boolean;
	version: boolean;
	help: boolean;
	model?: string;
	provider?: string;
	message?: string | undefined;
	session?: string;
	listSessions: boolean;
	listModels: boolean;
	contextLimit?: number | undefined;
	classic: boolean;
}

export function parseArgs(argv: string[]): CliArgs {
	const { values, positionals } = parse({
		args: argv,
		allowPositionals: true,
		options: {
			print: { type: "boolean", short: "p", default: false },
			yolo: { type: "boolean", default: false },
			version: { type: "boolean", short: "v", default: false },
			help: { type: "boolean", short: "h", default: false },
			model: { type: "string" },
			provider: { type: "string" },
			"list-models": { type: "boolean", default: false },
			session: { type: "string" },
			"list-sessions": { type: "boolean", default: false },
			"context-limit": { type: "string" },
			classic: { type: "boolean", default: false },
		},
	});

	const {
		"list-sessions": listSessions,
		"list-models": listModels,
		"context-limit": limit,
		...rest
	} = values;
	const contextLimit = limit === undefined ? undefined : Number(limit);
	if (contextLimit !== undefined && !(contextLimit > 0))
		throw new Error("--context-limit needs a positive number");
	return {
		...rest,
		listSessions,
		listModels,
		contextLimit,
		message: positionals.join(" ") || undefined,
	};
}

export const HELP = `cogent - minimal coding agent

USAGE
  cogent [options] "your task"
  echo "your task" | cogent -p

OPTIONS
  --model <id>    Model to use
  --provider <name>  openai, anthropic, gemini or groq
  --list-models   List models
  --context-limit <n>  Pretend the context window is n tokens
  --classic       Plain chat instead of the full interface
  --yolo          Let tools write files and run commands
  -p, --print     Stream output and exit
  -v, --version   Show version
  -h, --help      Show this help
  --session <id>   Resume a session
  --list-sessions  List saved sessions 
  `;
