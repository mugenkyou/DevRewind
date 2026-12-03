// DevRewind: readers for AI coding tools other than Claude Code.
// Each reader turns that tool's local history into the same aggregate shape the
// Claude Code scanner produces, so everything downstream (slides, personality) is shared.
// Read-only: nothing is written to, or uploaded from, any tool's data.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LANGS, GAP_CAP_MS, categorize, dayKey, inc, newAgg, scorePrompt, scoreReply } from './common.mjs';

// ---------- tool names -> the names the personality traits and slides count ----------
const TOOL_MAP = {
  read_file: 'Read', view_file: 'Read', view_file_outline: 'Read', readfile: 'Read', cat: 'Read',
  edit_file: 'Edit', search_replace: 'Edit', apply_patch: 'Edit', replace_file_content: 'Edit', multi_replace_file_content: 'Edit',
  strreplace: 'Edit', str_replace: 'Edit', multiedit: 'Edit', code_action: 'Edit', delete_file: 'Edit',
  write: 'Write', write_file: 'Write', create_file: 'Write', write_to_file: 'Write',
  grep: 'Grep', grep_search: 'Grep', ripgrep_raw_search: 'Grep', codebase_search: 'Grep', semantic_search: 'Grep',
  list_dir: 'Glob', list_directory: 'Glob', file_search: 'Glob', glob_file_search: 'Glob', glob: 'Glob', find_by_name: 'Glob',
  run_terminal_cmd: 'Bash', run_terminal_command: 'Bash', run_command: 'Bash', shell: 'Bash', terminal: 'Bash',
  web_search: 'WebSearch', search_web: 'WebSearch', web_fetch: 'WebFetch', read_url_content: 'WebFetch', fetch: 'WebFetch',
  todo_write: 'TodoWrite',
};
export function canonTool(name) {
  const n = String(name || '').toLowerCase().replace(/_v\d+$/, '');
  if (TOOL_MAP[n]) return TOOL_MAP[n];
  if (n.startsWith('mcp')) return 'MCP';
  return name || 'unknown';
}
const pick = (o, keys) => { for (const k of keys) if (o && typeof o[k] === 'string' && o[k]) return o[k]; return null; };
const PATH_KEYS = ['target_file', 'file_path', 'path', 'relativeWorkspacePath', 'relative_workspace_path', 'TargetFile', 'AbsolutePath', 'file'];
const TEXT_KEYS = ['contents', 'content', 'file_text', 'code_edit', 'new_string', 'new_str', 'CodeContent', 'ReplacementContent', 'replace', 'patch', 'diff'];

const ORIGIN = { cursor: 'Cursor', antigravity: 'Antigravity' };
export const sourceName = key => ORIGIN[key] || null;

// ---------- shared ingest: sessions of normalized events -> aggregate ----------
// event: { ts, role: 'user'|'assistant', text?, model?, usage?: {input, output, cacheRead, cacheWrite}, tools?: [{ name, args }] }
export function makeIngest(year, source, label) {
  const A = newAgg();
  const YEAR_START = new Date(year, 0, 1).getTime();
  const minuteMap = new Uint8Array(367 * 1440);
  const files = new Set();
  const day = k => (A.days[k] ||= { prompts: 0, msgs: 0, minutes: 0, tokens: 0, sessions: 0 });
  const mark = (from, to) => { const a = Math.max(0, Math.floor((from - YEAR_START) / 60000)), b = Math.min(minuteMap.length - 1, Math.floor((to - YEAR_START) / 60000)); for (let i = a; i <= b; i++) minuteMap[i] = 1; };
  const stats = { sessions: 0, prompts: 0 };

  function addSession({ project, events }) {
    const evs = events.filter(e => e && e.ts && new Date(e.ts).getFullYear() === year).sort((a, b) => a.ts - b.ts);
    if (!evs.length) return;
    const S = { start: evs[0].ts, end: evs.at(-1).ts, activeMs: 0, prompts: 0, msgs: 0, tokens: 0, text: '', textPrompts: 0, days: new Set() };
    let last = 0;
    for (const e of evs) {
      const d = new Date(e.ts), dk = dayKey(d);
      if (last && e.ts > last) { const add = Math.min(e.ts - last, GAP_CAP_MS); S.activeMs += add; day(dk).minutes += add / 60000; mark(e.ts - add, e.ts); } else mark(e.ts, e.ts);
      if (e.ts > last) last = e.ts;
      S.days.add(dk);
      if (e.role === 'user') {
        const text = (e.text || '').trim();
        if (!text) continue;
        A.prompts++; S.prompts++; day(dk).prompts++;
        A.hours[d.getHours()]++; A.weekdays[d.getDay()]++;
        inc(A.entrypoints, source);
        const words = scorePrompt(A, text);
        if (S.textPrompts < 3) { S.text += ' ' + text.slice(0, 1500); S.textPrompts++; }
        if (!A.firstPrompt || e.ts < A.firstPrompt.ts) A.firstPrompt = { ts: e.ts, text: text.replace(/\s+/g, ' ').slice(0, 160), project };
        if (!A.longestPrompt || words > A.longestPrompt.words) A.longestPrompt = { ts: e.ts, words };
        continue;
      }
      if (e.role !== 'assistant') continue;
      A.assistantTurns++; S.msgs++; day(dk).msgs++;
      if (e.text) scoreReply(A, e.text);
      if (e.model) {
        const m = (A.models[e.model] ||= { msgs: 0, input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
        m.msgs++;
        const u = e.usage || {};
        m.input += u.input || 0; m.output += u.output || 0; m.cacheRead += u.cacheRead || 0; m.cacheWrite += u.cacheWrite || 0;
        const tok = (u.input || 0) + (u.output || 0) + (u.cacheRead || 0) + (u.cacheWrite || 0);
        S.tokens += tok; day(dk).tokens += tok;
      }
      for (const t of e.tools || []) {
        const name = canonTool(t.name), args = t.args || {};
        inc(A.tools, name);
        if (name === 'WebSearch') A.webSearches++;
        if (name === 'WebFetch') A.webFetches++;
        if (name === 'TodoWrite') A.todoUpdates++;
        if (name === 'Bash') {
          const cmd = pick(args, ['command', 'CommandLine', 'cmd']) || '';
          if (/\bgit\b[^\n]*\bcommit\b/.test(cmd)) A.gitCommits++;
          if (/\bgit\b[^\n]*\bpush\b/.test(cmd)) A.gitPushes++;
        }
        if (name === 'Read' || name === 'Edit' || name === 'Write') {
          const fp = pick(args, PATH_KEYS);
          if (fp) {
            const base = path.basename(fp).toLowerCase();
            const ext = base === 'dockerfile' ? 'dockerfile' : base.includes('.') ? base.split('.').pop() : '';
            if (LANGS[ext]) inc(A.langs, LANGS[ext], name === 'Read' ? 1 : 3);
            if (name !== 'Read' && files.size < 200000) files.add(fp);
          }
          if (name !== 'Read') { const body = pick(args, TEXT_KEYS); if (body) A.linesWritten += body.split('\n').length; }
        }
      }
    }
    if (!S.prompts) return;
    stats.sessions++; stats.prompts += S.prompts;
    for (const k of S.days) day(k).sessions++;
    A.sessions.push({
      project: project || label, cwd: null, start: S.start, end: S.end, activeMin: Math.round(S.activeMs / 60000),
      prompts: S.prompts, msgs: S.msgs, tokens: S.tokens, entry: source, cat: categorize(S.text), weekday: new Date(S.start).getDay(),
    });
  }
  const finish = () => { A.filesTouched = files.size; return { agg: A, minuteMap, stats }; };
  return { addSession, finish };
}

// ---------- Cursor ----------
function cursorDir() {
  if (process.env.CURSOR_CONFIG_DIR) return process.env.CURSOR_CONFIG_DIR;
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), 'Cursor');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'Cursor');
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'Cursor');
}
async function loadSqlite() {
  const emit = process.emitWarning; process.emitWarning = () => {}; // node:sqlite prints an "experimental" notice; keep output clean
  try { return (await import('node:sqlite')).DatabaseSync; } catch { return null; } finally { process.emitWarning = emit; }
}
const unq = s => { try { return decodeURIComponent(s); } catch { return s; } };

export async function scanCursor(year) {
  const base = cursorDir();
  const dbFile = path.join(base, 'User', 'globalStorage', 'state.vscdb');
  if (!fs.existsSync(dbFile)) return null;
  const DatabaseSync = await loadSqlite();
  if (!DatabaseSync) return { skipped: 'Cursor history needs Node 22.5 or newer (node:sqlite). Update Node to include Cursor.' };
  let db, tmp = null;
  try { db = new DatabaseSync(dbFile, { readOnly: true }); db.prepare('select 1 from cursorDiskKV limit 1').get(); }
  catch {
    // Cursor may hold the file open; read a private copy instead. The original is never touched.
    try { tmp = path.join(os.tmpdir(), `dev-rewind-cursor-${process.pid}.vscdb`); fs.copyFileSync(dbFile, tmp); db = new DatabaseSync(tmp, { readOnly: true }); }
    catch (e) { return { skipped: `Couldn't open Cursor's history database (${e.message}).` }; }
  }
  try {
    // workspace id -> project folder name
    const wsName = {};
    const wsRoot = path.join(base, 'User', 'workspaceStorage');
    try {
      for (const id of fs.readdirSync(wsRoot)) {
        try { const j = JSON.parse(fs.readFileSync(path.join(wsRoot, id, 'workspace.json'), 'utf8')); const f = j.folder || j.workspace; if (f) wsName[id] = path.basename(unq(String(f)).replace(/\/+$/, '').replace(/\.code-workspace$/, '')) || null; } catch {}
      }
    } catch {}
    const header = {};
    try { for (const h of db.prepare('select composerId, workspaceId, isSubagent from composerHeaders').all()) header[h.composerId] = h; } catch {}

    const composers = {};
    for (const r of db.prepare("select key, value from cursorDiskKV where key like 'composerData:%'").all()) {
      let j; try { j = JSON.parse(r.value); } catch { continue; }
      const id = r.key.slice(13);
      if (!j || header[id]?.isSubagent) continue;
      const created = Number(j.createdAt) || 0, updated = Number(j.lastUpdatedAt) || created;
      if (!created || (new Date(created).getFullYear() > year) || (new Date(updated).getFullYear() < year)) continue;
      const order = (j.fullConversationHeadersOnly || []).map(b => b.bubbleId);
      const mn = j.modelConfig?.modelName;
      composers[id] = { created, updated, order, model: !mn || mn === 'default' ? 'Cursor Auto' : mn, bubbles: [] };
    }
    const ids = Object.keys(composers);
    if (!ids.length) return { agg: null, stats: { sessions: 0, prompts: 0 }, note: `Cursor has no chats from ${year}.` };

    // Only the fields we need are pulled out in SQL, so large tool results never reach JS.
    const rows = db.prepare(`select substr(key,10,36) cid, substr(key,47) bid, json_extract(value,'$.type') t, json_extract(value,'$.text') tx,
      json_extract(value,'$.createdAt') ts, json_extract(value,'$.toolFormerData.name') tn, substr(json_extract(value,'$.toolFormerData.rawArgs'),1,6000) ra,
      json_extract(value,'$.tokenCount.inputTokens') ti, json_extract(value,'$.tokenCount.outputTokens') tout
      from cursorDiskKV where key like 'bubbleId:%'`).all();
    for (const r of rows) composers[r.cid]?.bubbles.push(r);

    const ing = makeIngest(year, 'cursor', 'Cursor');
    for (const [id, c] of Object.entries(composers)) {
      const span = Math.max(0, c.updated - c.created), n = Math.max(1, c.order.length - 1);
      const events = [];
      for (const b of c.bubbles) {
        let ts = Date.parse(b.ts);
        if (!ts) { const i = c.order.indexOf(b.bid); ts = c.created + (i < 0 ? 0 : (i / n) * span); } // old chats have no per-message time
        if (b.t === 1) events.push({ ts, role: 'user', text: b.tx || '' });
        else if (b.t === 2) {
          let args = {}; if (b.ra) { try { args = JSON.parse(b.ra); } catch {} }
          events.push({ ts, role: 'assistant', text: b.tx || '', model: c.model,
            usage: { input: b.ti || 0, output: b.tout || 0 }, tools: b.tn ? [{ name: b.tn, args }] : [] });
        }
      }
      ing.addSession({ project: wsName[header[id]?.workspaceId] || 'Cursor', events });
    }
    const r = ing.finish();
    return { ...r, note: null };
  } finally { try { db.close(); } catch {} if (tmp) try { fs.unlinkSync(tmp); } catch {} }
}

// ---------- Antigravity ----------
const GENERIC_DIRS = new Set(['users', 'documents', 'github', 'desktop', 'downloads', 'projects', 'code', 'dev', 'repos', 'src', 'home', 'work']);
function projectFromPath(p) {
  let f = p.replace(/^file:\/+/i, '').replace(/^\/([a-z]:)/i, '$1');
  f = unq(f);
  if (/[\\/]\.(gemini|antigravity)[\\/]/i.test(f)) return null;
  let dir = path.dirname(f);
  for (let i = 0; i < 8 && dir && dir !== path.dirname(dir); i++, dir = path.dirname(dir)) {
    try { if (fs.existsSync(path.join(dir, '.git'))) return path.basename(dir); } catch {}
  }
  const segs = f.split(/[\\/]/).filter(Boolean).slice(0, -1);
  const home = segs.findIndex(s => s.toLowerCase() === 'users');
  const rest = segs.slice(home >= 0 ? home + 2 : 0).filter(s => !GENERIC_DIRS.has(s.toLowerCase()));
  return rest[0] || null;
}

export function scanAntigravity(year) {
  const brain = path.join(process.env.ANTIGRAVITY_DIR || path.join(os.homedir(), '.gemini', 'antigravity'), 'brain');
  let dirs; try { dirs = fs.readdirSync(brain); } catch { return null; }
  const ing = makeIngest(year, 'antigravity', 'Antigravity');
  let withLog = 0;
  for (const id of dirs) {
    const logs = path.join(brain, id, '.system_generated', 'logs');
    let lines = null;
    try { lines = fs.readFileSync(path.join(logs, 'transcript_full.jsonl'), 'utf8'); }
    catch {
      try { const cd = path.join(logs, 'chunks', 'transcript_full'); lines = fs.readdirSync(cd).sort().map(f => fs.readFileSync(path.join(cd, f), 'utf8')).join('\n'); } catch {}
    }
    if (!lines) continue;
    withLog++;
    const events = []; let project = null, model = null;
    for (const ln of lines.split('\n')) {
      if (!ln) continue;
      let o; try { o = JSON.parse(ln); } catch { continue; }
      const ts = Date.parse(o.created_at);
      if (!ts) continue;
      const c = typeof o.content === 'string' ? o.content : '';
      if (o.type === 'USER_INPUT') {
        const text = c.replace(/^\s*<USER_REQUEST>\s*/i, '').replace(/\s*<\/USER_REQUEST>[\s\S]*$/i, '').trim();
        if (!project) { const m = text.match(/(?<![A-Za-z0-9])(?:[a-z]:[\\/]|file:\/\/\/)[^\s`'"<>]+/i); if (m) project = projectFromPath(m[0]); }
        events.push({ ts, role: 'user', text });
      } else if (o.source === 'MODEL') {
        if (o.model) model = o.model; // most steps omit the model; they belong to the last one named
        if (o.type === 'PLANNER_RESPONSE') {
          events.push({ ts, role: 'assistant', text: c, model,
            usage: { input: o.input_tokens || 0, output: o.output_tokens || 0, cacheRead: o.cache_read_tokens || 0 },
            tools: (o.tool_calls || []).map(t => ({ name: t.name, args: t.args || {} })) });
        } else if (['VIEW_FILE', 'CODE_ACTION', 'RUN_COMMAND', 'GREP_SEARCH', 'LIST_DIRECTORY'].includes(o.type)) {
          const fp = (c.match(/File Path: `([^`]+)`/) || c.match(/(?:Created|Edited|Modified) file (file:\/\/\/\S+)/) || [])[1];
          if (!project && fp) project = projectFromPath(fp);
          const cmd = (c.match(/Task Description: ([^\n]+)/) || [])[1];
          const last = events.at(-1);
          const tool = { name: o.type, args: { ...(fp ? { path: unq(fp.replace(/^file:\/+/i, '')) } : {}), ...(cmd ? { command: cmd } : {}) } };
          if (last && last.role === 'assistant') last.tools.push(tool); else events.push({ ts, role: 'assistant', text: '', model: null, tools: [tool] });
        }
      }
    }
    ing.addSession({ project, events });
  }
  if (!withLog) return null;
  const r = ing.finish();
  return { ...r, note: `Antigravity: read ${withLog} of ${dirs.length} conversations. The rest are stored in a binary format and are skipped.` };
}

// ---------- any other tool: a plain JSONL file you export or write yourself ----------
// One JSON object per line: { "ts": "2026-03-01T10:00:00Z", "role": "user"|"assistant", "text": "...",
//   "model": "gpt-5", "session": "abc", "project": "my-app", "input_tokens": 100, "output_tokens": 50 }
export function scanImport(file, year, label = 'Imported') {
  const raw = fs.readFileSync(file, 'utf8');
  let rows;
  try { const j = JSON.parse(raw); rows = Array.isArray(j) ? j : (j.messages || j.events || []); }
  catch { rows = raw.split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }); }
  const key = String(label).toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'imported';
  const ing = makeIngest(year, key, label);
  const bySession = new Map();
  let seen = 0, unreadable = 0;
  for (const r of rows) {
    if (!r || typeof r !== 'object') { unreadable++; continue; }
    seen++;
    const ts = Date.parse(r.ts || r.timestamp || r.created_at || r.time);
    const role = String(r.role || r.sender || '').toLowerCase();
    if (!ts || !['user', 'human', 'assistant', 'ai', 'model', 'bot'].includes(role)) { unreadable++; continue; }
    const sid = String(r.session || r.session_id || r.conversation || r.chat || '');
    (bySession.get(sid) || bySession.set(sid, []).get(sid)).push({
      ts, role: ['user', 'human'].includes(role) ? 'user' : 'assistant', text: String(r.text ?? r.content ?? r.message ?? ''),
      model: r.model || null, project: r.project || null,
      usage: { input: r.input_tokens || 0, output: r.output_tokens || 0, cacheRead: r.cache_read_tokens || 0 },
      tools: (r.tools || []).map(t => (typeof t === 'string' ? { name: t } : t)),
    });
  }
  for (const evs of bySession.values()) {
    evs.sort((a, b) => a.ts - b.ts);
    // No session id: split on 30 minutes of silence.
    const groups = []; let cur = null;
    for (const e of evs) { if (!cur || e.ts - cur.at(-1).ts > 30 * 60000) groups.push(cur = []); cur.push(e); }
    for (const g of groups) ing.addSession({ project: g.find(e => e.project)?.project || label, events: g });
  }
  const r = ing.finish();
  return { ...r, key, label, note: seen ? (unreadable ? `${label}: ${unreadable} of ${seen} lines had no usable time or role and were skipped.` : null) : `${label}: no events found in ${path.basename(file)}.` };
}
