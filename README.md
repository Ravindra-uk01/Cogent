# cogent

A small coding agent for the terminal. It lets a language model read, edit and run
code in your project, and asks before changing anything.

## Setup

Requires Node 22.12+ and one API key.

```bash
npm install
cp .env.example .env    # add your key
npm run dev
```

## Usage

| Command                             | What it does                             |
| ----------------------------------- | ---------------------------------------- |
| `npm run dev`                       | Full-screen chat                         |
| `npm run dev -- "task"`             | One task, then exit                      |
| `--provider`, `--model`             | Choose openai, anthropic, gemini or groq |
| `--session <id>`, `--list-sessions` | Resume or list conversations             |
| `--yolo`                            | Run tools without asking                 |
| `--classic`                         | Plain chat                               |
| `--context-limit <n>`               | Compact sooner                           |

In chat: `/help` `/model` `/tools` `/context` `/compact` `/sessions` `/session` `/clear` `/exit`

## Configuration

`~/.cogent/settings.json` is overridden by `.cogent/settings.json`, then by
`COGENT_PROVIDER` and `COGENT_MODEL`. A resumed session keeps its own provider
and model. Command-line flags override all of these.
Project notes in `AGENTS.md` or `CLAUDE.md` are sent to the model.

## Layout

`providers/` talk to models, `tools/` act on your machine, `agent/` runs the loop,
`modes/` and `tui/` draw, `session/` saves.

## Demo

A web page that replays one request step by step, with scripted data and no API key:

```bash
cd demo
npm install
npm run dev
```

## Development

`npm test` · `npm run check` · `npm run build`
