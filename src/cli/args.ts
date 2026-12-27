import { parseArgs as parse } from "node:util";

export interface CliArgs {
	print: boolean;
	yolo: boolean;
	version: boolean;
	help: boolean;
	model?: string;
	message?: string | undefined;
	session?: string;
	listSessions: boolean;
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
			session: { type: "string" },
			"list-sessions": { type: "boolean", default: false },
		},
	});

	const { "list-sessions": listSessions, ...rest } = values;
	return { ...rest, listSessions, message: positionals.join(" ") || undefined };
}

export const HELP = `cogent - minimal coding agent

USAGE
  cogent [options] "your task"
  echo "your task" | cogent -p

OPTIONS
  --model <id>    Model to use
  --yolo          Let tools write files and run commands
  -p, --print     Stream output and exit
  -v, --version   Show version
  -h, --help      Show this help
  --session <id>   Resume a session
  --list-sessions  List saved sessions 
  `;

