---
name: dev-rewind
description: Use when someone says "dev rewind", "devrewind", "/dev-rewind", "my year in AI coding", "my coding wrapped", "my Claude Wrapped", "my Cursor wrapped", or asks for a Spotify Wrapped style recap of how they used AI coding tools. Reads the local history on this computer from Claude Code, Cursor and Antigravity (plus any other tool through a JSONL import, and a claude.ai chat export if given), then builds a story page with music, a guess-the-number quiz, a coding personality and a shareable 1080x1920 summary card. Nothing is uploaded.
argument-hint: [--year 2026] [--name Alex] [--chat <claude.ai export zip>] [--import <events.jsonl>]
---

# DevRewind

One command turns a person's AI coding history into a Spotify Wrapped style story: up to 24 full-screen slides with a soundtrack, then a share card they can save and post. Everything runs on their computer. No API key, no install, no upload. It works from any agent that can run a shell command: Claude Code, Cursor, Antigravity, or anything else.

## What it reads

| Source | Where | Notes |
|---|---|---|
| **Claude Code** | `~/.claude/projects/**.jsonl` (or `CLAUDE_CONFIG_DIR`) | Full detail: models, tokens, skills, tools, time |
| **Cursor** | Cursor's `state.vscdb` (`%APPDATA%/Cursor`, `~/Library/Application Support/Cursor`, `~/.config/Cursor`) | Needs Node 22.5+. Read-only. Cursor doesn't record token counts, so it adds no dollar estimate |
| **Antigravity** | `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript_full.jsonl` | Only conversations that have a plain-text log; older ones are stored in a binary format and are skipped, and the script says how many |
| **Any other tool** | `--import events.jsonl` | One JSON object per line, see below |
| **claude.ai chats** | `--chat <export zip>` | Only when the user provides an export |

Sources that aren't on the machine are skipped silently. If more than one is found, the story gets a "Your tools" slide with the split.

## Run it

1. Check Node is there (18 or newer; 22.5 or newer to include Cursor):

   ```bash
   node --version
   ```

   If it's missing, tell them to install Node LTS from nodejs.org and stop.

2. Work out whether there's anything extra to include:
   - A claude.ai export path (`.zip`, the unzipped folder, or `conversations.json`): pass it with `--chat`.
   - If they say they downloaded their export but didn't give a path, look for the newest `data-*.zip` in Downloads, tell them which file you found, and confirm before using it. It holds their private chats.
   - History from another tool (Codex, Copilot, Windsurf, an API log): see "Import any tool" below.
   - Otherwise run without extras. Don't ask about an export unless step 3 finds no history.

3. Build it. Pass any other arguments they gave (`--year`, `--name`). The script prints progress to stderr and the finished page path to stdout, then opens the page in their browser.

   ```bash
   node "<this skill folder>/scripts/wrapped.mjs" [--chat "<export path>"] [--import "<file>" --import-label "Codex"]
   ```

   - Source switches: `--no-claude-code`, `--no-cursor`, `--no-antigravity`.
   - `--no-open` skips opening the browser. `--out <dir>` changes where files go (default `~/dev-rewind/`).
   - `--year 2025` builds an earlier year if their history reaches back that far.
   - Big histories take a minute or two (about 2 minutes for 30 GB). Run it in the background if your harness allows, and tell them it's scanning.
   - If it exits saying there's no history, none of the tools above has sessions from that year on this computer. Suggest `--year`, `--import`, or a claude.ai export.
   - If a source can't be read (for example Cursor on Node 18) the script says so and carries on with the rest. Pass that on in one line.

4. Read the JSON written next to the page (`dev-rewind-<year>.json`) and give a short teaser without spoiling the reveals: their hours, top model, which tools it found (`sources`), and that a personality is waiting at the end. Then give the page path and tell them to turn the sound on and tap through.

5. If `coverage.partial` is true, tell them in one line: Claude Code deletes sessions older than 30 days by default, so that part of the story starts on `coverage.codeFirstDay`. Adding `"cleanupPeriodDays": 400` to `~/.claude/settings.json` keeps a full year next time. Don't change their settings unless they ask. Mention anything in `coverage.notes` (for example partial Antigravity coverage).

## Import any tool

For a tool with no reader (Codex, Copilot, Windsurf, Aider, an API log), write or convert its history to JSONL and pass `--import <file> --import-label "<tool name>"`:

```jsonl
{"ts":"2026-03-01T10:00:00Z","role":"user","text":"build a landing page","session":"a","project":"my-app"}
{"ts":"2026-03-01T10:00:20Z","role":"assistant","text":"Here is a plan","model":"gpt-5.2-codex","session":"a","input_tokens":1200,"output_tokens":300}
```

- `ts` (ISO time or epoch ms) and `role` (`user` or `assistant`) are required. Lines without them are skipped and counted.
- Optional: `text`, `model`, `session` (otherwise chats split after 30 quiet minutes), `project`, `input_tokens`, `output_tokens`, `tools` (list of tool names).
- A JSON array, or `{ "messages": [...] }`, also works.
- Imported tools show up in the "Your tools" split, the model lineup and the clock. Other vendors' models get no dollar value.

## What's in the story

Cover, first prompt of the year (typed out), days active as twelve little calendars with the longest streak, a guess-the-hours quiz, hours with AI, prompts and words (as a shelf of novels), top model reveal, your tools (when more than one), top projects, the Claude app (chats, artifacts; only with an export), most-played skills, the AI's toolbox, use-case "genres", languages, the coding clock, the biggest day, the receipts (please, thank you, "You're absolutely right", Esc presses), the API-price value of the Claude usage, a top-percent estimate, the coding personality (12 types plus a four-letter code), and the share card.

Slides without data are skipped. Controls: tap right for next, left for back, hold to pause. Arrow keys, space, `p` (pause) and `m` (mute) work on desktop. `?mute=1` starts muted. `?demo=1` shows sample data.

## Privacy

- The scan reads only the files listed in the table above, plus the export or import file they point it at. Cursor's database is opened read-only (or copied to a temp file if Cursor has it locked). Nothing is written to any tool's data and nothing leaves the machine.
- The page shows the first prompt of the year, project folder names and the title of their longest chat. The share card never shows prompt text, project names or chat titles, so it's safe to post.

## Files

- `scripts/wrapped.mjs`: walks the history, runs the Claude Code scan on worker threads, merges the other sources, computes the stats, writes the JSON and the page.
- `scripts/scan-worker.mjs`: parses Claude Code transcripts.
- `scripts/providers.mjs`: the Cursor, Antigravity and `--import` readers, and the tool-name table that maps each tool's names onto Read / Edit / Bash / etc.
- `scripts/chat-export.mjs`: reads the claude.ai export.
- `scripts/common.mjs`: scoring rules all readers share (genres, receipts, word counts, languages).
- `scripts/install.mjs`: links this folder into each tool's skills folder.
- `assets/template.html`: the story player, music engine and share card. The data is inlined, so the output is one self-contained HTML file.

## Estimates

- Hours are wall-clock time with an AI actively working or being prompted, with gaps over 10 minutes cut. Parallel sessions are counted once; the "your AI logged X hours" line shows the summed total.
- Value uses Anthropic list prices on token counts for Claude models only. Cursor records no tokens and other vendors' models aren't priced, so they add nothing. It isn't what a subscriber paid, and the slide says so.
- The top percent compares Claude Code usage alone with Anthropic's published Claude Code figure (about $13 per active day on average, under $30 for 90% of users). It's hidden when there's no Claude Code usage.
- Cursor chats from before Cursor stored per-message times get their messages spread evenly between the chat's start and last update.
- The claude.ai export format isn't published; if a real export reads as zero chats, compare its `conversations.json` with `chat-export.mjs`.
