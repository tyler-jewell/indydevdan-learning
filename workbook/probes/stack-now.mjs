// Probes for the component "stack-now" (probes/<component id>.mjs): measures what this Mac runs today. Nothing is assumed.
// Each probe returns { id, layer, label, status, detail, measured? }.
// status: works | flaky | broken | missing | unprobed
// Spawns use argument arrays, never a shell string.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const REPO = join(import.meta.dir ?? new URL('.', import.meta.url).pathname, '..', '..');
const sh = (cmd, args = [], timeout = 8000, cwd) => {
  const t = performance.now();
  const r = spawnSync(cmd, args, { encoding: 'utf8', timeout, cwd });
  return { ok: r.status === 0, code: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim(), ms: Math.round(performance.now() - t), missing: r.error?.code === 'ENOENT', timedOut: r.error?.code === 'ETIMEDOUT' };
};
const where = c => { const r = sh('/usr/bin/which', [c], 3000); return r.ok ? r.out : null; };
const firstLine = s => (s || '').split('\n')[0].slice(0, 90);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- the seeded project: three known strict errors and one badly formatted file ----------
function seedProject() {
  const dir = mkdtempSync(join(tmpdir(), 'harness-probe-'));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify({ compilerOptions: { strict: true, noUncheckedIndexedAccess: true, target: 'ES2023', module: 'ESNext', moduleResolution: 'bundler', skipLibCheck: true, noEmit: true, types: [] }, include: ['src'] }));
  const seeded = 'export const n: number = "not a number";\nexport function f(a) { return a; }\nconst xs: string[] = ["a"];\nexport const y: string = xs[0];\n';
  writeFileSync(join(dir, 'src', 'seed-error.ts'), seeded);
  writeFileSync(join(dir, 'src', 'unformatted.ts'), 'const   a  =  {b:1,c :2}\nexport {a}\n');
  return { dir, seeded };
}

// ---------- a minimal LSP client: asks one server for diagnostics on the seeded file ----------
const treeRssMB = pid => {
  const rows = sh('/bin/ps', ['-A', '-o', 'pid=,ppid=,rss='], 4000).out.split('\n').map(l => l.trim().split(/\s+/).map(Number));
  const seen = new Set([pid]); let total = 0, grew = true;
  while (grew) { grew = false; for (const [p, pp, rss] of rows) if (!seen.has(p) && seen.has(pp)) { seen.add(p); grew = true; } }
  for (const [p, , rss] of rows) if (seen.has(p)) total += rss;
  return Math.round(total / 1024);
};
function lsp(cmd, args, dir, file, text, waitMs = 8000) {
  return new Promise(resolve => {
    const t0 = performance.now();
    let p; try { p = spawn(cmd, args, { cwd: dir, stdio: ['pipe', 'pipe', 'pipe'] }); } catch { return resolve({ error: 'could not start' }); }
    let buf = Buffer.alloc(0), nextId = 0, pushed = null, done = false; const pend = new Map();
    const frame = m => { const b = JSON.stringify(m); return `Content-Length: ${Buffer.byteLength(b)}\r\n\r\n${b}`; };
    const send = m => { try { p.stdin.write(frame(m)); } catch { /* server already gone */ } };
    const finish = out => { if (done) return; done = true; try { p.kill(); } catch { /* gone */ } resolve(out); };
    const req = (method, params, ms = waitMs) => new Promise(res => { const id = ++nextId; pend.set(id, res); send({ jsonrpc: '2.0', id, method, params }); setTimeout(() => { if (pend.delete(id)) res(null); }, ms); });
    p.on('error', () => finish({ error: 'could not start' }));
    p.stderr.on('data', () => {});
    p.stdout.on('data', d => {
      buf = Buffer.concat([buf, d]);
      for (;;) {
        const i = buf.indexOf('\r\n\r\n'); if (i < 0) return;
        const m = /Content-Length: (\d+)/i.exec(buf.subarray(0, i).toString()); if (!m) { buf = Buffer.alloc(0); return; }
        const len = +m[1]; if (buf.length < i + 4 + len) return;
        let msg = {}; try { msg = JSON.parse(buf.subarray(i + 4, i + 4 + len).toString()); } catch { /* skip */ }
        buf = buf.subarray(i + 4 + len);
        if (msg.method === 'textDocument/publishDiagnostics') pushed = msg.params.diagnostics;
        if (msg.id !== undefined && msg.method) send({ jsonrpc: '2.0', id: msg.id, result: msg.method === 'workspace/configuration' ? (msg.params.items || []).map(() => null) : null });
        else if (pend.has(msg.id)) { pend.get(msg.id)(msg); pend.delete(msg.id); }
      }
    });
    (async () => {
      const root = pathToFileURL(dir).href;
      const init = await req('initialize', { processId: process.pid, rootUri: root, workspaceFolders: [{ uri: root, name: 'probe' }], capabilities: { textDocument: { publishDiagnostics: {}, diagnostic: {}, formatting: {} }, workspace: { configuration: true, workspaceFolders: true } } });
      if (!init) return finish({ error: 'no reply to initialize' });
      send({ jsonrpc: '2.0', method: 'initialized', params: {} });
      const doc = pathToFileURL(join(dir, file)).href;
      send({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri: doc, languageId: 'typescript', version: 1, text } } });
      let diags = null;
      if (init.result?.capabilities?.diagnosticProvider) { const r = await req('textDocument/diagnostic', { textDocument: { uri: doc } }); diags = r?.result?.items ?? null; }
      else { const end = Date.now() + waitMs; while (pushed === null && Date.now() < end) await sleep(100); diags = pushed; }
      finish({ diagnostics: diags, ms: Math.round(performance.now() - t0), rssMB: treeRssMB(p.pid) });
    })();
  });
}

export async function run() {
  const probes = [];
  const add = (id, layer, label, status, detail, measured) => probes.push({ id, layer, label, status, detail, ...(measured ? { measured } : {}) });
  const tool = (id, layer, label, cmd, args = ['--version']) => {
    const path = where(cmd); if (!path) return add(id, layer, label, 'missing', 'not installed');
    const r = sh(cmd, args, 8000); add(id, layer, label, 'works', firstLine(r.out || r.err) || path, { path });
  };

  // machine
  const mem = Number(sh('/usr/sbin/sysctl', ['-n', 'hw.memsize']).out) / 2 ** 30;
  add('machine', 'machine', 'This Mac', 'works', `${sh('/usr/sbin/sysctl', ['-n', 'machdep.cpu.brand_string']).out || 'Apple silicon'} · ${Math.round(mem)} GB · macOS ${sh('/usr/bin/sw_vers', ['-productVersion']).out}`, { ramGB: Math.round(mem) });

  // runtimes
  const cs = where('container') ? sh('container', ['system', 'status'], 8000) : null;
  if (!cs) add('container', 'runtime', 'Apple container', 'missing', 'not installed');
  else add('container', 'runtime', 'Apple container', /running/i.test(cs.out) ? 'works' : 'broken', `${firstLine(sh('container', ['--version']).out)} · ${/running/i.test(cs.out) ? 'running' : 'not running'}`);
  tool('bun', 'runtime', 'bun', 'bun'); tool('node', 'runtime', 'node', 'node'); tool('git', 'runtime', 'git', 'git'); tool('wrangler', 'runtime', 'wrangler', 'wrangler'); tool('cloudflared', 'runtime', 'cloudflared', 'cloudflared');

  // local model: is the router up, is the file there, does it answer
  const base = 'http://127.0.0.1:8080';
  let models = null;
  try { models = (await (await fetch(`${base}/v1/models`, { signal: AbortSignal.timeout(3000) })).json()).data; } catch { /* not running */ }
  if (!models) add('model-router', 'model', 'Model server', 'missing', `nothing answering on ${base}`);
  else {
    add('model-router', 'model', 'Model server', 'works', `llama.cpp router on :8080 · ${models.length} model${models.length === 1 ? '' : 's'} listed`);
    const m = models[0], args = m?.status?.args || [], file = args[args.indexOf('--model') + 1];
    add('model-file', 'model', `Model file (${m.id})`, file && existsSync(file) ? 'works' : 'broken', file ? (existsSync(file) ? file : `not found: ${file}`) : 'no model path in the router config');
    const t = performance.now(); let ans = null;
    try { const r = await fetch(`${base}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: m.id, messages: [{ role: 'user', content: 'Reply with the single word: ready' }], max_tokens: 8, temperature: 0 }), signal: AbortSignal.timeout(20000) }); ans = (await r.json()).choices?.[0]?.message?.content ?? null; } catch { /* no answer */ }
    const ms = Math.round(performance.now() - t);
    add('model-answers', 'model', 'Model answers a prompt', ans ? 'works' : 'broken', ans ? `answered in ${ms} ms` : `no answer within 20 s`, { ms });
  }

  // type check and format
  const { dir, seeded } = seedProject();
  if (!where('tsc')) add('tsc-cli', 'check', 'tsc check (one-shot)', 'missing', 'not installed');
  else {
    const r = sh('/usr/bin/time', ['-l', 'tsc', '--noEmit', '-p', dir], 15000);
    const errors = (r.out.match(/error TS\d+/g) || []).length, peak = Number((/(\d+)\s+maximum resident set size/.exec(r.err) || [])[1] || 0);
    add('tsc-cli', 'check', 'tsc check (one-shot)', errors >= 3 && r.ms < 3000 ? 'works' : 'broken', `${errors} seeded errors found in ${r.ms} ms · peak ${Math.round(peak / 2 ** 20)} MB · exits after each check (not resident)`, { ms: r.ms, errors, peakMB: Math.round(peak / 2 ** 20) });
  }
  if (where('tsc')) {
    const runs = [];
    for (let i = 0; i < 5; i++) runs.push(await lsp('tsc', ['--lsp', '--stdio'], dir, 'src/seed-error.ts', seeded));
    const hit = runs.filter(x => Array.isArray(x.diagnostics) && x.diagnostics.length >= 3).length;
    const ms = median(runs.map(x => x.ms).filter(Boolean)), rss = median(runs.map(x => x.rssMB).filter(Boolean));
    add('tsc-lsp', 'check', 'tsc language server (native)', hit === 5 ? 'works' : hit === 0 ? 'broken' : 'flaky', `found the seeded errors on the first request ${hit} of 5 times · ${rss} MB resident each · median ${ms} ms`, { detected: hit, runs: 5, medianMs: ms, residentMB: rss });
  }
  if (where('typescript-language-server')) {
    const x = await lsp('typescript-language-server', ['--stdio'], dir, 'src/seed-error.ts', seeded, 10000);
    const got = Array.isArray(x.diagnostics) ? x.diagnostics.length : 0;
    add('tsls', 'check', 'typescript-language-server (JS)', got >= 3 ? 'works' : 'broken', got >= 3 ? `${got} errors` : 'no diagnostics in 10 s. TypeScript 7 ships no tsserver for it to run', { residentMB: x.rssMB });
  } else add('tsls', 'check', 'typescript-language-server (JS)', 'missing', 'not installed');
  if (!where('biome')) add('biome', 'check', 'Biome format', 'missing', 'not installed');
  else { const r = sh('biome', ['format', join(dir, 'src', 'unformatted.ts')], 8000); add('biome', 'check', 'Biome format (one-shot)', !r.ok && /format/i.test(r.out + r.err) ? 'works' : 'broken', `flagged the badly formatted file in ${r.ms} ms`, { ms: r.ms }); }

  // harnesses
  const hv = (id, label, cmd) => { const p = where(cmd); if (!p) { add(id, 'harness', label, 'missing', 'not installed'); return null; } return firstLine(sh(cmd, ['--version'], 8000).out); };
  const cv = hv('claude', 'Claude Code', 'claude');
  if (cv) { const pl = sh('claude', ['plugin', 'list'], 15000, REPO).out; add('claude', 'harness', 'Claude Code', /tyler-harness@tyler-local[\s\S]{0,200}enabled/.test(pl) ? 'works' : 'broken', `${cv} · loads .agents as the plugin tyler-harness`); }
  const gv = hv('grok', 'Grok', 'grok');
  if (gv) { const v = sh('grok', ['plugin', 'validate', '.agents'], 15000, REPO); add('grok', 'harness', 'Grok', /valid/i.test(v.out) ? 'works' : 'broken', `${gv} · accepts the .agents plugin unchanged`); }
  const pv = hv('pi', 'Pi', 'pi');
  if (pv) add('pi', 'harness', 'Pi', 'unprobed', `${pv} · reads .agents/skills per its docs; not probed`);

  // hooks
  const settings = existsSync(join(REPO, '.claude/settings.json')) ? JSON.parse(readFileSync(join(REPO, '.claude/settings.json'), 'utf8')) : {};
  const hooks = Object.keys(settings.hooks || {}).length + (existsSync(join(REPO, '.agents/hooks')) ? 1 : 0);
  add('hooks', 'hooks', 'Type check and format hooks', hooks ? 'works' : 'missing', hooks ? `${hooks} configured` : 'none configured');

  rmSync(dir, { recursive: true, force: true });
  return probes;
}
