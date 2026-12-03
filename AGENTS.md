# DevRewind: instructions for AI agents

DevRewind turns a user's local AI coding history (Claude Code, Cursor, Antigravity, or any tool via `--import`) into a Spotify Wrapped style story page. It is plain Node with no dependencies, so any agent that can run a shell command can use it.

When the user asks for "dev rewind", "/dev-rewind", their "year in AI coding" or a "coding wrapped":

1. Run `node --version`. It needs 18 or newer (22.5 or newer to read Cursor).
2. Run the script from this folder:

   ```bash
   node scripts/wrapped.mjs
   ```

   Useful flags: `--year 2025`, `--name Alex`, `--chat <claude.ai export zip>`, `--import <events.jsonl> --import-label "Codex"`, `--no-cursor`, `--no-antigravity`, `--no-claude-code`, `--out <dir>`, `--no-open`.
3. The page is written to `~/dev-rewind/dev-rewind-<year>.html` (and a `.json` beside it) and opened in the browser. Give the user that path.
4. Tell them to turn the sound on and tap through. Don't reveal the numbers before they see them; a one-line teaser is fine.

Everything stays on the machine. Never upload the page or the JSON. Read `SKILL.md` for the full behavior, the import format and the estimates.
