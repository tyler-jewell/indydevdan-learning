// Local workbook server. Serves /Users/mbp/workspaces read-only (so pages reach the frame cache in the
// sibling disler mirror) and saves Tyler's decision choices to workbook/data/choices.json.
// Run through portless, from the workspaces root:
//   cd /Users/mbp/workspaces && portless workbook /opt/homebrew/bin/bun indydevdan-learning/workbook/serve.mjs
import { readFileSync, writeFileSync, existsSync, statSync, renameSync } from 'node:fs';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = dirname(fileURLToPath(import.meta.url));
const ROOT = normalize(join(W, '..', '..'));
const CHOICES = join(W, 'data', 'choices.json');
const API = '/indydevdan-learning/workbook/api/choices';
const PORT = Number(process.env.PORT || 4316);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const CHOICE = new Set(['use', 'refuse', 'open', 'other']);

const readChoices = () => existsSync(CHOICES) ? JSON.parse(readFileSync(CHOICES, 'utf8')) : { choices: {}, history: [] };
const decisionIds = () => new Set(JSON.parse(readFileSync(join(W, 'data', 'decisions.json'), 'utf8')).decisions.map(d => d.id));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

Bun.serve({
  hostname: '127.0.0.1',
  port: PORT,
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
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Read only.', { status: 405 });
    let path = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!path.startsWith(ROOT)) return new Response('Not found.', { status: 404 });
    if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
    if (!existsSync(path) || path.split('/').some(p => p.startsWith('.') && p !== '.' && p !== '..') || /\.env/.test(path)) return new Response('Not found.', { status: 404 });
    return new Response(Bun.file(path), { headers: { 'content-type': TYPES[extname(path).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  }
});
console.log(`workbook serving ${ROOT} on 127.0.0.1:${PORT}; choices save to ${CHOICES}`);
