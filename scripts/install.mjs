#!/usr/bin/env node
// DevRewind: links (or copies) this folder into each AI tool's skills folder so /dev-rewind works there.
//   node scripts/install.mjs [--tool claude|cursor|antigravity|all] [--copy] [--uninstall]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const H = os.homedir();
const argv = process.argv.slice(2);
const flag = n => argv.includes('--' + n);
const want = (i => (i === -1 ? 'all' : argv[i + 1]))(argv.indexOf('--tool'));
const NAME = 'dev-rewind';
const TOOLS = {
  claude: { label: 'Claude Code', root: path.join(process.env.CLAUDE_CONFIG_DIR || path.join(H, '.claude')), skills: 'skills' },
  cursor: { label: 'Cursor', root: path.join(H, '.cursor'), skills: 'skills' },
  antigravity: { label: 'Antigravity', root: path.join(H, '.gemini'), skills: path.join('config', 'skills') },
};

let did = 0;
for (const [key, t] of Object.entries(TOOLS)) {
  if (want !== 'all' && want !== key) continue;
  if (!fs.existsSync(t.root)) { console.log(`- ${t.label}: not found at ${t.root}, skipped`); continue; }
  const dest = path.join(t.root, t.skills, NAME);
  let st = null; try { st = fs.lstatSync(dest); } catch {}
  if (flag('uninstall')) {
    if (!st) { console.log(`- ${t.label}: nothing to remove`); continue; }
    // A link is removed as a link; a real folder only if it's a copy we made.
    if (st.isSymbolicLink()) fs.rmdirSync(dest);
    else if (fs.existsSync(path.join(dest, 'SKILL.md')) && /^name: dev-rewind$/m.test(fs.readFileSync(path.join(dest, 'SKILL.md'), 'utf8'))) fs.rmSync(dest, { recursive: true });
    else { console.log(`- ${t.label}: ${dest} isn't a DevRewind install, left alone`); continue; }
    console.log(`- ${t.label}: removed ${dest}`); did++; continue;
  }
  if (st) { console.log(`- ${t.label}: already installed at ${dest}`); did++; continue; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    if (flag('copy')) throw new Error('copy requested');
    fs.symlinkSync(SRC, dest, process.platform === 'win32' ? 'junction' : 'dir');
    console.log(`- ${t.label}: linked ${dest} -> ${SRC}`);
  } catch {
    fs.cpSync(SRC, dest, { recursive: true, filter: p => !/[\\/](\.git|node_modules)([\\/]|$)/.test(p) });
    console.log(`- ${t.label}: copied to ${dest}`);
  }
  did++;
}
if (!did) console.log('No supported tool found. DevRewind still runs anywhere with: node scripts/wrapped.mjs');
else if (!flag('uninstall')) console.log('\nOpen a NEW chat in the tool and type /dev-rewind (skills load when a chat starts).');
