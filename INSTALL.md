# Install DevRewind

DevRewind reads your local AI coding history and builds a Wrapped-style story. It's plain Node with no dependencies: clone it, optionally link it into your tools, run it. There is no build step and nothing to `npm install`.

**Contents:** [Requirements](#requirements) · [Install](#install) · [Run](#run) · [Add your Claude app chats](#add-your-claude-app-chats) · [Import any other tool](#import-any-other-tool) · [Keep a full year](#keep-a-full-year-of-claude-code-history) · [Update](#update) · [Uninstall](#uninstall) · [Troubleshooting](#troubleshooting)

## Requirements

| | |
|---|---|
| **Node.js 18+** | Check with `node --version`. Get it at [nodejs.org](https://nodejs.org). Cursor history needs **22.5+**. |
| **git** | Only for the manual install. |
| **History** | Some sessions from Claude Code, Cursor or Antigravity on this computer, or an `--import` file. |
| **OS** | Windows, macOS or Linux. |

No API key and no account. Nothing is uploaded.

## Install

### Option 1: let an agent do it (easiest)

Paste this into Claude Code, Cursor, Antigravity or any agent that can run commands:

```
Clone https://github.com/mugenkyou/DevRewind into ~/DevRewind, run node scripts/install.mjs in it, then run node scripts/wrapped.mjs and open the page it writes.
```

### Option 2: git clone

**macOS / Linux**

```bash
git clone https://github.com/mugenkyou/DevRewind ~/DevRewind
node ~/DevRewind/scripts/install.mjs
```

**Windows (PowerShell)**

```powershell
git clone https://github.com/mugenkyou/DevRewind "$env:USERPROFILE\DevRewind"
node "$env:USERPROFILE\DevRewind\scripts\install.mjs"
```

`install.mjs` looks for each tool and links this folder into its skills folder (a junction on Windows, a symlink elsewhere, or a copy if linking isn't allowed):

| Tool | Skill folder |
|---|---|
| Claude Code | `~/.claude/skills/dev-rewind` |
| Cursor | `~/.cursor/skills/dev-rewind` |
| Antigravity | `~/.gemini/config/skills/dev-rewind` (global) or `.agents/skills/dev-rewind` in a project |

Choose one tool with `--tool claude`, `--tool cursor` or `--tool antigravity`, or force a copy with `--copy`. Tools that aren't installed are skipped. You can also skip this step and just run the script (below).

### Option 3: download the zip

On the [repo page](https://github.com/mugenkyou/DevRewind) click **Code → Download ZIP**, unzip it somewhere (for example `~/DevRewind`), then run `node scripts/install.mjs` from inside it.

### Check it worked

```bash
ls ~/.claude/skills/dev-rewind     # or ~/.cursor/skills/dev-rewind
```

You should see `SKILL.md`, `scripts/`, `assets/` and `docs/`.

## Run

Skills load when a chat starts, so **open a new chat** in Claude Code, Cursor or Antigravity, then type:

```
/dev-rewind
```

DevRewind scans your history, builds the page and opens it in your browser. Turn the sound on and tap through: tap right for next, left for back, hold to pause. At the end pick a color and save your share card.

### From a terminal (works with any setup)

```bash
node ~/DevRewind/scripts/wrapped.mjs
```

| Option | What it does |
|---|---|
| `--year 2025` | Build an earlier year, if your history reaches back that far |
| `--name Alex` | The name shown on the cover and card |
| `--chat <path>` | Include a claude.ai export (the `.zip`, the folder, or `conversations.json`) |
| `--import <file>` | Include any other tool's history ([format](#import-any-other-tool)) |
| `--import-label "Codex"` | The name shown for that tool |
| `--no-claude-code` / `--no-cursor` / `--no-antigravity` | Leave a source out |
| `--out <folder>` | Where to save the page (default `~/dev-rewind/`) |
| `--no-open` | Don't open the browser when done |

The page is saved as `~/dev-rewind/dev-rewind-<year>.html`. It's a single file, so you can reopen it or send it to yourself any time.

### What each tool contributes

- **Claude Code**: sessions, prompts, models, token counts, skills, tools, active time.
- **Cursor**: chats and agent runs with prompts, models, tools, languages and time. No token counts, so no dollar estimate.
- **Antigravity**: conversations that have a plain-text log. It prints how many of your conversations that covers; the rest are stored in a binary format and are skipped.
- With more than one tool you also get a **Your tools** slide.
- Only Claude models get a dollar value, and the "Top X% of Claude Code users" slide only appears if you used Claude Code.

## Add your Claude app chats

Claude Code history lives on your computer. Your Claude app chats live on claude.ai, so they need an export:

1. On claude.ai or Claude Desktop go to **Settings → Privacy → Export data**. This can't be done from the phone apps.
2. Anthropic emails you a download link. Download the zip right away, because the link expires after 24 hours.
3. Run `/dev-rewind` and tell it where the zip is, for example: *"use my export at ~/Downloads/data-2026-12-01.zip"*, or pass `--chat <zip>`. You don't need to unzip it.

On Team and Enterprise plans an owner may need to allow exports first.

## Import any other tool

For a tool with no built-in reader (Codex, Copilot, Windsurf, Aider, an API log), write its history as JSONL, one event per line:

```jsonl
{"ts":"2026-03-01T10:00:00Z","role":"user","text":"build a landing page","session":"a","project":"my-app"}
{"ts":"2026-03-01T10:00:20Z","role":"assistant","text":"Here is a plan","model":"gpt-5.2-codex","session":"a","input_tokens":1200,"output_tokens":300}
```

```bash
node ~/DevRewind/scripts/wrapped.mjs --import events.jsonl --import-label "Codex"
```

- Required: `ts` (ISO time or epoch ms) and `role` (`user` or `assistant`). Lines without them are skipped, and the count is printed.
- Optional: `text`, `model`, `session` (otherwise a chat ends after 30 quiet minutes), `project`, `input_tokens`, `output_tokens`, `tools` (a list of tool names).
- A JSON array, or `{ "messages": [...] }`, also works.
- Any model works. Models from other vendors show in your lineup but get no dollar value.

## Keep a full year of Claude Code history

Claude Code deletes sessions older than 30 days by default, so a fresh install may show about a month of it. To keep a whole year next time, add this to `~/.claude/settings.json`:

```json
{ "cleanupPeriodDays": 400 }
```

Sessions that were already deleted can't be recovered. Cursor and Antigravity keep their own history, so this only affects Claude Code.

## Update

```bash
git -C ~/DevRewind pull
```

On Windows: `git -C "$env:USERPROFILE\DevRewind" pull`. Linked installs update with it.

## Uninstall

```bash
node ~/DevRewind/scripts/install.mjs --uninstall
```

This removes only the links (or copies) it made. Then delete the `DevRewind` folder if you like. Pages you already generated stay in `~/dev-rewind/` until you delete them.

## Troubleshooting

**`/dev-rewind` isn't found.**
Open a *new* chat, because skills load at the start. Run `node ~/DevRewind/scripts/install.mjs` and check that `SKILL.md` sits directly in the tool's skills folder (a nested `dev-rewind/dev-rewind/` from unzipping is the usual cause).

**`node` is not recognized.**
Install Node 18 or newer from [nodejs.org](https://nodejs.org), then open a new terminal and run `node --version`.

**"Cursor history needs Node 22.5 or newer."**
Update Node. Everything else still builds without Cursor.

**"No AI coding history … was found".**
None of the tools has sessions from that year on this computer. Try `--year`, add `--import` for another tool, or add a claude.ai export. It lists exactly where it looked.

**The Claude Code numbers only cover the last month.**
That's the 30-day cleanup. See [Keep a full year](#keep-a-full-year-of-claude-code-history). The page tells you when your history starts.

**Antigravity says it read only some of my conversations.**
Only conversations with a plain-text transcript can be read. Older ones are stored in a binary format and are skipped.

**Cursor chats from before this year look bunched together.**
Older Cursor chats have no per-message times, so their messages are spread evenly between the chat's start and last update.

**My claude.ai export reads as zero chats.**
The export format isn't published and can change. The script prints what it found. Please [open an issue](https://github.com/mugenkyou/DevRewind/issues) with that output (not your chats).

**The browser didn't open.**
Run with `--no-open` and open the printed `.html` path yourself.

**There's no sound.**
Browsers block audio until you tap. Press the sound button on the page, or press `m`.

## Privacy

Everything runs on your computer. Other tools' data is only read: Cursor's database is opened read-only, or copied to a temp file if Cursor has it locked. The page shows your first prompt of the year, your project folder names and your longest chat's title. The share card leaves all of those out, so it's safe to post.
