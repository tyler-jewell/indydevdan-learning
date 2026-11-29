// Local workbook server. Serves /Users/mbp/workspaces read-only (so pages reach the frame cache in the
// sibling disler mirror) and saves Tyler's decision choices to workbook/data/choices.json.
// Run through portless, from the workspaces root:
//   cd /Users/mbp/workspaces && portless workbook /opt/homebrew/bin/bun indydevdan-learning/workbook/serve.mjs
import { readFileSync, writeFileSync, existsSync, statSync, renameSync, mkdirSync, appendFileSync, watch, readdirSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = dirname(fileURLToPath(import.meta.url));
const ROOT = normalize(join(W, '..', '..'));
const CHOICES = join(W, 'data', 'choices.json');
const API = '/indydevdan-learning/workbook/api/choices';
const CHAT = '/indydevdan-learning/workbook/api/chat/';
const HARNESS = '/indydevdan-learning/workbook/api/harness';
const EVENTS = '/indydevdan-learning/workbook/api/events';
const PORT = Number(process.env.PORT || 4316);
const BUN = process.execPath;

// ---------- Live reload: rebuild data when it changes, then tell open pages ----------
const clients = new Set();
const enc = new TextEncoder();
const send = (event, data) => { const msg = enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); for (const c of clients) { try { c.enqueue(msg); } catch { clients.delete(c); } } };
// Generated or local-only files never trigger a reload: the build writes them, and choices and chat are saved from the page.
const QUIET = [/^data\.js$/, /^videos\/\d\d\.html$/, /^data\/(chat|runs|reviews|evals)\//, /^data\/choices\.json/, /\.tmp$/, /(^|\/)\./];
let timer = null, building = false, again = false, needsBuild = false;
async function rebuild() {
  if (building) { again = true; return; }
  building = true;
  try {
    const p = Bun.spawn([BUN, join(W, 'build.mjs')], { cwd: join(W, '..'), stdout: 'pipe', stderr: 'pipe' });
    const [out, errText] = await Promise.all([new Response(p.stdout).text(), new Response(p.stderr).text()]);
    await p.exited;
    if (p.exitCode === 0) send('reload', { built: true });
    else {
      // A check failure prints an ERROR line; a data file that is not valid JSON throws and prints to stderr.
      const lines = (out + '\n' + errText).split('\n').map(l => l.trim()).filter(Boolean);
      const msg = lines.find(l => l.startsWith('ERROR')) || lines.find(l => /^(\w*Error|error): /.test(l)) || lines[0] || 'Build failed.';
      send('error', { message: msg.replace(/^(ERROR\s+|error: )/, '').slice(0, 300) });
    }
  } finally { building = false; if (again) { again = false; rebuild(); } }
}
watch(W, { recursive: true }, (_ev, name) => {
  if (!name || QUIET.some(re => re.test(name))) return;
  if (/^data\//.test(name)) needsBuild = true;
  clearTimeout(timer);
  timer = setTimeout(() => { if (needsBuild) { needsBuild = false; rebuild(); } else send('reload', { built: false }); }, 150);
});
const PAGE = /^(core|v(0[1-9]|[1-4]\d|50))$/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const CHOICE = new Set(['use', 'refuse', 'open', 'other']);

const readChoices = () => existsSync(CHOICES) ? JSON.parse(readFileSync(CHOICES, 'utf8')) : { choices: {}, history: [] };
const decisionIds = () => new Set(JSON.parse(readFileSync(join(W, 'data', 'decisions.json'), 'utf8')).decisions.map(d => d.id));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
  idleTimeout: 0,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === API) {
      if (req.method === 'GET') return json(readChoices());
      if (req.method !== 'POST') return json({ error: 'Use GET or POST.' }, 405);
      let body; try { body = await req.json(); } catch { return json({ error: 'Send JSON.' }, 400); }
      const { id, choice } = body || {};
      const note = typeof body?.note === 'string' ? body.note.slice(0, 4000) : '';
      if (!/^D-\d{3}$/.test(id || '') || !decisionIds().has(id)) return json({ error: `Unknown decision ${id}.` }, 400);
      if (choice !== null && !CHOICE.has(choice)) return json({ error: 'choice must be use, refuse, open, other, or null to clear.' }, 400);
      if (choice === 'other' && !note.trim()) return json({ error: 'Other needs a note saying what you chose.' }, 400);
      const data = readChoices();
      const at = new Date().toISOString();
      if (choice === null) delete data.choices[id];
      else data.choices[id] = { choice, note, at };
      data.history.push({ id, choice, note, at });
      const tmp = CHOICES + '.tmp';
      writeFileSync(tmp, JSON.stringify(data, null, 1) + '\n');
      renameSync(tmp, CHOICES);
      return json({ saved: data.choices[id] || null });
    }
    if (url.pathname === HARNESS) {
      // The harness tab's data: the component list plus the latest eval records. Nothing is hand-set.
      const harness = JSON.parse(readFileSync(join(W, 'data', 'harness.json'), 'utf8'));
      const models = existsSync(join(W, 'data', 'models.json')) ? JSON.parse(readFileSync(join(W, 'data', 'models.json'), 'utf8')).models : [];
      const latest = {};
      const dir = join(W, 'data', 'evals');
      if (existsSync(dir)) for (const f of readdirSync(dir).filter(f => f.endsWith('.jsonl'))) {
        const recs = readFileSync(join(dir, f), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
        latest[f.slice(0, -6)] = { probe: recs.filter(r => r.kind === 'probe').at(-1) || null, lastVerify: recs.filter(r => r.kind === 'verify').at(-1) || null, runs: recs.length };
      }
      return json({ harness, models, latest });
    }
    if (url.pathname === EVENTS) {
      let ctl;
      const stream = new ReadableStream({
        start(c) { ctl = c; clients.add(c); c.enqueue(enc.encode(': connected\n\n')); },
        cancel() { clients.delete(ctl); }
      });
      return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' } });
    }
    if (url.pathname.startsWith(CHAT)) {
      const page = url.pathname.slice(CHAT.length);
      if (!PAGE.test(page)) return json({ error: `Unknown page ${page}.` }, 404);
      const file = join(W, 'data', 'chat', `${page}.jsonl`);
      if (req.method === 'GET') {
        const lines = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : [];
        return json({ messages: lines.slice(-500).map(l => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) });
      }
      if (req.method !== 'POST') return json({ error: 'Use GET or POST.' }, 405);
      let body; try { body = await req.json(); } catch { return json({ error: 'Send JSON.' }, 400); }
      const text = typeof body?.text === 'string' ? body.text.trim() : '';
      if (!text) return json({ error: 'Write a message first.' }, 400);
      if (text.length > 8000) return json({ error: 'Messages are limited to 8000 characters.' }, 400);
      mkdirSync(dirname(file), { recursive: true });
      const msg = { at: new Date().toISOString(), from: 'tyler', text };
      appendFileSync(file, JSON.stringify(msg) + '\n');
      return json({ saved: msg });
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Read only.', { status: 405 });
    let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT)) return new Response('Not found.', { status: 404 });
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
    if (!existsSync(path) || path.split('/').some(p => p.startsWith('.') && p !== '.' && p !== '..') || /\.env/.test(path)) return new Response('Not found.', { status: 404 });
    return new Response(Bun.file(path), { headers: { 'content-type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  }
});
console.log(`workbook serving ${ROOT} on 127.0.0.1:${PORT}; choices save to ${CHOICES}`);
