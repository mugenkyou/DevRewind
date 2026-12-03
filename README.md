<p align="center"><img src="logo.png" alt="DevRewind logo" width="140"></p>

<h1 align="center">DevRewind</h1>

<p align="center"><b>Your year in AI coding, told like Spotify Wrapped.</b><br>
One command turns your Claude Code, Cursor and Antigravity history (or any AI tool) into a story with music, a personality and a share card.</p>

<p align="center">
  <a href="https://devrewind.vercel.app/"><img alt="Website" src="https://img.shields.io/badge/site-devrewind.vercel.app-E2653A"></a>
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-6C4BFF"></a>
  <img alt="Node 18+" src="https://img.shields.io/badge/node-%E2%89%A518-161412">
  <img alt="Works with Claude Code, Cursor, Antigravity" src="https://img.shields.io/badge/works%20with-Claude%20Code%20%C2%B7%20Cursor%20%C2%B7%20Antigravity-FF7AB8">
  <img alt="Runs locally" src="https://img.shields.io/badge/runs-100%25%20local-C8F43A">
  <a href="https://github.com/mugenkyou/DevRewind/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/mugenkyou/DevRewind?style=flat&color=FFC53D"></a>
</p>

<p align="center">
  <a href="#install-in-a-minute">Install</a> ·
  <a href="#works-with">Works with</a> ·
  <a href="#what-youll-get">What you'll get</a> ·
  <a href="INSTALL.md">Full install guide</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#faq">FAQ</a>
</p>

![DevRewind slides: cover, hours, top model, receipts, personality, and the share card](docs/hero.jpg)

## Install in a minute

You need Node 18 or newer (`node --version`). Cursor support needs Node 22.5 or newer.

**Easiest.** Paste this into any AI agent (Claude Code, Cursor, Antigravity, anything that can run a command):

```
Clone https://github.com/mugenkyou/DevRewind into ~/DevRewind, run node scripts/install.mjs in it, then run node scripts/wrapped.mjs and open the page it writes.
```

**Or by hand.**

```bash
# macOS / Linux
git clone https://github.com/mugenkyou/DevRewind ~/DevRewind
node ~/DevRewind/scripts/install.mjs
```

```powershell
# Windows (PowerShell)
git clone https://github.com/mugenkyou/DevRewind "$env:USERPROFILE\DevRewind"
node "$env:USERPROFILE\DevRewind\scripts\install.mjs"
```

`install.mjs` finds Claude Code, Cursor and Antigravity and adds the `/dev-rewind` skill to each one it finds.

**Then run it.** Open a *new* chat in any of them and type:

```
/dev-rewind
```

Or run it straight from a terminal, no agent needed:

```bash
node ~/DevRewind/scripts/wrapped.mjs
```

DevRewind scans your history, builds the page and opens it in your browser. Turn the sound on and tap through. At the end, pick a color and save your card.

Stuck, or want updates, uninstall steps and troubleshooting? See the **[full install guide](INSTALL.md)**.

## Works with

| Tool | How it's read | Notes |
|---|---|---|
| **Claude Code** | `~/.claude/projects` | Full detail: models, tokens, skills, tools, time |
| **Cursor** | Cursor's local database, read-only | Needs Node 22.5+. Cursor stores no token counts, so no dollar estimate |
| **Antigravity** | The plain-text conversation logs | Conversations stored in a binary format are skipped, and it tells you how many |
| **Any other tool** | `--import events.jsonl` | Codex, Copilot, Windsurf, Aider, an API log. Any model |
| **claude.ai chats** | `--chat <export zip>` | Optional. [How to export](INSTALL.md#add-your-claude-app-chats) |

When more than one is found you get a **Your tools** slide with the split. See [importing another tool](INSTALL.md#import-any-other-tool) for the file format.

## What you'll get

Up to 24 full-screen slides you tap through like a story, with a soundtrack that builds as the reveals get bigger. These screenshots use sample data from a made-up user, so yours will show your own numbers.

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/cover.jpg" width="180" alt="Cover slide"> | <img src="docs/first-prompt.jpg" width="180" alt="Your first prompt of the year"> | <img src="docs/days.jpg" width="180" alt="Days active as twelve calendars"> | <img src="docs/hours.jpg" width="180" alt="Hours with AI"> |
| Cover | First prompt | Days active | Hours (after a quiz) |
| <img src="docs/top-model.jpg" width="180" alt="Top model reveal"> | <img src="docs/tools.jpg" width="180" alt="Your tools: the split across AI tools"> | <img src="docs/skills.jpg" width="180" alt="Most-played skills"> | <img src="docs/receipts.jpg" width="180" alt="The receipts"> |
| Top model | Your tools | Top skills | The receipts |
| <img src="docs/personality.jpg" width="180" alt="Coding personality"> | | | |
| Your personality | | | |

Along the way it also covers your top projects, your AI's toolbox, your genres and languages, your coding clock, your biggest day, what your Claude usage would have cost at API prices, and roughly where you rank.

### Share card

At the end you get a 1080x1920 share card in four colors. It leaves out your prompts and project names, so it's safe to post.

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/card-1.jpg" width="180" alt="Share card, orange"> | <img src="docs/card-2.jpg" width="180" alt="Share card, purple"> | <img src="docs/card-3.jpg" width="180" alt="Share card, dark"> | <img src="docs/card-4.jpg" width="180" alt="Share card, pink"> |

## Highlights

- **A story, not a dashboard.** Tap right for next, left for back, hold to pause.
- **Every tool, any model.** Claude, GPT, Gemini, Grok, Composer: whatever you used shows up in your lineup.
- **Music and a quiz.** Guess your hours before it tells you.
- **A coding personality.** Four letters, one type, with a runner-up.
- **Receipts.** How often your AI said "You're absolutely right", how many times you said please.
- **No setup.** No API key, no account, no `npm install`. One command, one HTML file.

## Options

```bash
node ~/DevRewind/scripts/wrapped.mjs [options]
```

| Option | What it does |
|---|---|
| `--year 2025` | Build an earlier year |
| `--name Alex` | Name shown on the cover and card |
| `--chat <export zip>` | Include a claude.ai export |
| `--import <file> --import-label "Codex"` | Include any other tool's history |
| `--no-claude-code` `--no-cursor` `--no-antigravity` | Leave a source out |
| `--out <folder>` | Where to save the page (default `~/dev-rewind`) |
| `--no-open` | Don't open the browser |

The page is saved to `~/dev-rewind/dev-rewind-<year>.html`. It's one file, so you can open it again any time.

## Privacy

Everything runs on your computer and nothing is uploaded. Other tools' data is only read: Cursor's database is opened read-only (or copied to a temp file if Cursor has it locked). The page shows your first prompt of the year, your project folder names and your longest chat's title. The share card leaves all of those out, so it's safe to post.

## FAQ

**Which models and tools does it support?**
Claude Code, Cursor and Antigravity are read automatically, with any model they used. Anything else works through `--import`.

**Why does it only show about a month of Claude Code?**
Claude Code deletes sessions older than 30 days by default. Add `{ "cleanupPeriodDays": 400 }` to `~/.claude/settings.json` to keep a full year next time.

**`/dev-rewind` isn't found.**
Open a new chat. Skills load when a chat starts. Run `node ~/DevRewind/scripts/install.mjs` if you haven't.

**Does it work on Windows, Mac and Linux?**
Yes.

**Is it official?**
No. It's an independent project, not affiliated with Anthropic, Cursor, Google or Spotify.

More answers in [INSTALL.md](INSTALL.md#troubleshooting).

## Repo layout

| Path | What it is |
|---|---|
| `SKILL.md` / `AGENTS.md` | What Claude Code, Cursor, Antigravity and other agents read |
| `scripts/wrapped.mjs` | Entry point: scans, merges, builds the page |
| `scripts/providers.mjs` | The Cursor, Antigravity and `--import` readers |
| `scripts/scan-worker.mjs` | The Claude Code reader |
| `scripts/install.mjs` | Links the skill into each tool |
| `assets/template.html` | The story player, music engine and share card |
| `site/` | The project website ([devrewind.vercel.app](https://devrewind.vercel.app/)) |
| `docs/` | Screenshots used in this README |

## Credits

Made by [@sachinskyte](https://x.com/sachinskyte) on X. An independent project, not affiliated with Anthropic, Cursor, Google or Spotify.

If you like it, a ⭐ on the repo helps people find it.

## License

[MIT](LICENSE)
