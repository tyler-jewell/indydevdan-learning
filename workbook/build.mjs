// Workbook build and check. Run from the repo root:
//   /opt/homebrew/bin/bun workbook/build.mjs          validate, then write data.js and the 50 page shells
//   /opt/homebrew/bin/bun workbook/build.mjs --check  validate only; exit 1 on any error
//
// Sources: workbook/data/curriculum.json, workbook/data/decisions.json, workbook/data/videos/NN.json
// Frames are read from the mirror cache to prove each cited frame exists. Nothing is copied.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = dirname(fileURLToPath(import.meta.url));
await import(join(W, 'flow.js'));
const flowCheck = globalThis.WBFlow.check;
const MIRROR = '/Users/mbp/workspaces/disler/media/youtube/cache';
const checkOnly = process.argv.includes('--check');
const read = p => { try { return JSON.parse(readFileSync(join(W, p), 'utf8')); } catch (e) { throw new Error(`${p} is not valid JSON: ${e.message}`); } };
const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const pad = n => String(n).padStart(2, '0');
const secs = t => String(t).split(':').reduce((a, x) => a * 60 + Number(x), 0);

const cur = read('data/curriculum.json');
const principles = read('data/principles.json');
const choices = existsSync(join(W, 'data/choices.json')) ? read('data/choices.json') : { choices: {}, history: [] };
const PIDS = new Set(principles.principles.map(p => p.id));
if (principles.principles.length !== 10) err('principles', `expected 10 core principles, found ${principles.principles.length}`);
const { decisions, aliases = {} } = read('data/decisions.json');
const videos = {};
for (const f of readdirSync(join(W, 'data/videos')).filter(f => /^\d\d\.json$/.test(f)).sort()) {
  videos[Number(f.slice(0, 2))] = read(`data/videos/${f}`);
}
const byN = Object.fromEntries(cur.videos.map(v => [v.n, v]));
if (cur.videos.length !== 50) err('curriculum', `expected 50 videos, found ${cur.videos.length}`);

// ---------- Decisions ----------
const D = {}, keys = {}, slots = {};
const MARKS = ['use', 'refuse', 'open'];
for (const d of decisions) {
  const w = d.id || '(no id)';
  if (!/^D-\d{3}$/.test(d.id || '')) err(w, 'id must look like D-001');
  if (D[d.id]) err(w, 'duplicate id');
  D[d.id] = d;
  if (!d.key) err(w, 'missing key');
  else if (keys[d.key]) err(w, `same key as ${keys[d.key]} (${d.key}): decide once, then touch it`);
  else keys[d.key] = d.id;
  for (const f of ['short', 'question', 'answer', 'why', 'area']) if (!d[f]) err(w, `missing ${f}`);
  if (!MARKS.includes(d.mark)) err(w, `mark must be one of ${MARKS.join(', ')}`);
  if (!['agent', 'tyler'].includes(d.decidedBy)) err(w, 'decidedBy must be agent or tyler');
  if (!(Number.isInteger(d.introducedIn) && d.introducedIn >= 0 && d.introducedIn <= 50)) err(w, 'introducedIn must be 0-50');
  if (d.mark === 'use' && !d.proof) err(w, 'a will-use decision needs proof: what counts as working');
  if (d.slot && d.mark === 'use') {
    if (slots[d.slot]) err(w, `slot "${d.slot}" already answered with will use by ${slots[d.slot]}: conflicting choices`);
    else slots[d.slot] = d.id;
  }
  if (d.principle != null && !PIDS.has(d.principle)) err(w, `principle ${d.principle} is not one of P1 to P10`);
  if (d.principle == null) err(w, 'not placed under a core principle: every decision rolls up to exactly one');
  if (d.difficulty != null && !['hard', 'medium', 'easy'].includes(d.difficulty)) err(w, 'difficulty must be hard, medium, or easy');
  if (d.relation != null && !['settles', 'moots', 'refines'].includes(d.relation)) err(w, 'relation must be settles, moots, or refines');
  for (const t of d.touchedBy || []) {
    if (!(t.n > d.introducedIn)) err(w, `touched by video ${t.n}, which is not after video ${d.introducedIn}`);
    if (!byN[t.n]) err(w, `touched by unknown video ${t.n}`);
    if (!t.note) err(w, `touch from video ${t.n} needs a note`);
    if (t.challenge && !t.note) err(w, `challenge from video ${t.n} needs a reason`);
  }
}

for (const [from, to] of Object.entries(aliases)) {
  if (D[from]) err(from, `is both a decision and an alias of ${to}`);
  if (!D[to]) err(from, `aliases ${to}, which does not exist`);
}

// ---------- Page ownership ----------
if (existsSync(join(W, 'data/pages.json'))) {
  const pages = read('data/pages.json'), owner = {};
  const ids = ['core', ...Array.from({ length: 50 }, (_, i) => `v${pad(i + 1)}`)];
  for (const id of ids) {
    const p = pages[id];
    if (!p) { err('pages', `no entry for ${id}`); continue; }
    if (!Array.isArray(p.owns) || !p.owns.length) err(`pages ${id}`, 'owns at least one file');
    for (const f of p.owns || []) {
      if (!existsSync(join(W, f))) err(`pages ${id}`, `owns ${f}, which does not exist`);
      if (owner[f]) err(`pages ${id}`, `${f} is also owned by ${owner[f]}`); else owner[f] = id;
    }
  }
  for (const f of pages.protected || []) {
    // choices.json is created the first time Tyler makes a choice.
    if (!f.includes('*') && f !== 'data/choices.json' && !existsSync(join(W, f))) err('pages protected', `${f} does not exist`);
    if (owner[f]) err('pages protected', `${f} is protected but owned by ${owner[f]}`);
  }
  for (const v of Object.values(videos)) if (v.readByAgent && !owner[`data/videos/${pad(v.n)}.json`]) err(`video ${pad(v.n)}`, 'its data file is not owned by any page');
}

// ---------- Hierarchy ----------
for (const d of decisions) {
  if (d.parent == null) continue;
  if (!D[d.parent]) { err(d.id, `parent ${d.parent} does not exist`); continue; }
  if (d.parent === d.id) err(d.id, 'is its own parent');
  if (!d.relation) err(d.id, 'has a parent but no relation');
  const seen = new Set([d.id]); let p = d.parent;
  while (p) { if (seen.has(p)) { err(d.id, `parent chain loops through ${p}`); break; } seen.add(p); p = D[p]?.parent; }
}
const kids = {}; decisions.forEach(d => { if (d.parent && D[d.parent]) (kids[d.parent] ||= []).push(d.id); });
const leverage = {};
const lev = id => leverage[id] ??= (kids[id] || []).reduce((a, k) => a + 1 + lev(k), 0);
decisions.forEach(d => lev(d.id));

// ---------- Videos ----------
const impls = {};
for (const [nStr, v] of Object.entries(videos)) {
  const n = Number(nStr), w = `video ${pad(n)}`, c = byN[n];
  if (v.n !== n) err(w, `n is ${v.n} but the file is ${pad(n)}.json`);
  if (!c) { err(w, 'not in the curriculum'); continue; }
  if (!v.readByAgent) continue;
  if (!v.name) err(w, 'missing name');
  if (!(v.concept || []).length) err(w, 'missing concept');
  if ((v.items || []).length < 4) err(w, 'index at least 4 transcript items');
  if (!(v.frames || []).length) err(w, 'cite at least one frame');

  let frameIndex = null;
  try { frameIndex = JSON.parse(readFileSync(join(MIRROR, c.id, 'frames.json'), 'utf8')); } catch { err(w, 'no frames.json in the mirror cache'); }
  for (const f of v.frames || []) {
    if (!existsSync(join(MIRROR, c.id, f.file))) err(w, `frame ${f.file} is not in the mirror cache`);
    if (frameIndex && !frameIndex.frames.some(x => x.file === f.file)) err(w, `frame ${f.file} is not in frames.json`);
    if (secs(f.t) > c.duration_s) err(w, `frame time ${f.t} is past the end of the video`);
    if (!f.caption || !f.alt) err(w, `frame ${f.t} needs a caption and alt text`);
  }

  const intro = new Set(v.decisions?.introduces || []), touch = new Set(v.decisions?.touches || []);
  const regIntro = decisions.filter(d => d.introducedIn === n).map(d => d.id);
  const regTouch = decisions.filter(d => (d.touchedBy || []).some(t => t.n === n)).map(d => d.id);
  for (const id of regIntro) if (!intro.has(id)) err(w, `${id} is introduced here in the registry but not listed in decisions.introduces`);
  for (const id of intro) {
    if (!D[id]) err(w, `introduces unknown ${id}`);
    else if (D[id].introducedIn !== n) err(w, `${id} is introduced by video ${D[id].introducedIn}, not here: list it under touches`);
  }
  for (const id of regTouch) if (!touch.has(id)) err(w, `${id} records a touch from this video but decisions.touches does not list it`);
  for (const id of touch) {
    if (!D[id]) err(w, `touches unknown ${id}`);
    else if (!(D[id].touchedBy || []).some(t => t.n === n)) err(w, `touches ${id} but the registry has no touch note from this video`);
  }
  if (!intro.size && !touch.size) err(w, 'no decisions introduced or touched');

  for (const it of v.items || []) {
    if (!it.item || !it.at || !it.why) err(w, `item "${it.item}" needs item, at, and why`);
    if (secs(it.at) > c.duration_s) err(w, `item "${it.item}" at ${it.at} is past the end of the video`);
    if (it.decision == null) { if (it.mark) err(w, `item "${it.item}" has a mark but no decision: every mark must be a registry decision`); continue; }
    const d = D[it.decision];
    if (!d) { err(w, `item "${it.item}" points at unknown ${it.decision}`); continue; }
    if (!intro.has(d.id) && !touch.has(d.id) && d.introducedIn !== 0) err(w, `item "${it.item}" uses ${d.id}, which this video neither introduces nor touches`);
    if (d.introducedIn > n) err(w, `item "${it.item}" uses ${d.id} from a later video`);
    const challenged = (d.touchedBy || []).some(t => t.n === n && t.challenge);
    if (it.mark && it.mark !== d.mark && !challenged) err(w, `item "${it.item}" is marked ${it.mark} but ${d.id} is ${d.mark}; record a challenge or match it`);
  }
  for (const r of v.repos || []) if (r.decision && !D[r.decision]) err(w, `repo ${r.name} points at unknown ${r.decision}`);

  const im = v.implementation;
  if (!im) { err(w, 'missing implementation'); continue; }
  if (im.id !== `I-${pad(n)}`) err(w, `implementation id must be I-${pad(n)}`);
  for (const f of ['title', 'what', 'doneWhen']) if (!im[f]) err(w, `implementation needs ${f}`);
  if (!['specified', 'built', 'tried'].includes(im.status)) err(w, 'implementation status must be specified, built, or tried');
  if (n > 1 && !(im.dependsOn || []).length) err(w, 'implementation must build on at least one earlier implementation');
  for (const dep of im.dependsOn || []) {
    const m = Number(dep.slice(2));
    if (!/^I-\d\d$/.test(dep) || !(m < n)) err(w, `depends on ${dep}, which is not an earlier implementation`);
  }
  if (!(im.implements || []).length) err(w, 'implementation must implement at least one decision');
  for (const id of im.implements || []) {
    const d = D[id];
    if (!d) err(w, `implements unknown ${id}`);
    else {
      if (d.mark !== 'use') err(w, `implements ${id}, which is marked ${d.mark}`);
      if (d.introducedIn > n) err(w, `implements ${id}, which a later video introduces`);
    }
  }
  if (im.flow) for (const p of flowCheck(im.flow)) err(w, `demo flow: ${p}`);
  else warn(w, 'implementation has no demo flow yet');
  impls[im.id] = { n, im };
}
for (const { n, im } of Object.values(impls)) {
  for (const dep of im.dependsOn || []) if (!impls[dep]) err(`video ${pad(n)}`, `depends on ${dep}, which has no implementation yet`);
}
const implemented = new Set(Object.values(impls).flatMap(x => x.im.implements || []));
const filled = Object.values(videos).filter(v => v.readByAgent).length;
for (const d of decisions) {
  if (d.mark === 'use' && d.introducedIn > 0 && !implemented.has(d.id)) {
    (filled === 50 ? err : warn)(d.id, `will use, but no implementation builds it yet`);
  }
}

// ---------- Principle rollup and suggested order ----------
const WEIGHT = { hard: 3, medium: 2, easy: 1 };
for (const { n, im } of Object.values(impls)) {
  const ps = (im.implements || []).map(id => D[id]?.principle).filter(Boolean);
  if (!ps.length) continue;
  const count = ps.reduce((a, p) => ((a[p] = (a[p] || 0) + 1), a), {});
  im.principle = Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en', { numeric: true }))[0][0];
}
const score = n => decisions.filter(d => d.introducedIn === n && d.decidedBy === 'agent' && d.mark !== 'refuse')
  .reduce((a, d) => a + (WEIGHT[d.difficulty] || 1) * (1 + (leverage[d.id] || 0)), 0);
const order = [], placed = new Set();
const ready = n => ((videos[n]?.implementation?.dependsOn) || []).every(dep => placed.has(Number(dep.slice(2))));
while (order.length < 50) {
  const cand = cur.videos.map(v => v.n).filter(n => !placed.has(n) && ready(n));
  if (!cand.length) { err('order', 'implementation dependencies leave videos unplaceable'); break; }
  cand.sort((a, b) => score(b) - score(a) || a - b);
  const pick = cand[0]; order.push({ n: pick, score: score(pick) }); placed.add(pick);
}

for (const [id, c] of Object.entries(choices.choices || {})) {
  if (!D[id]) { err('choices', `choice for unknown ${id}`); continue; }
  if (c.choice !== 'use') for (const { im } of Object.values(impls)) if ((im.implements || []).includes(id)) warn(id, `Tyler chose ${c.choice}, but ${im.id} builds it: that implementation must change`);
}

// ---------- Report ----------
const challenges = decisions.flatMap(d => (d.touchedBy || []).filter(t => t.challenge).map(t => `${d.id} challenged by video ${t.n}: ${t.note}`));
console.log(`decisions ${decisions.length}  videos filled ${filled}/50  implementations ${Object.keys(impls).length}  challenges ${challenges.length}`);
for (const c of challenges) console.log(`  challenge  ${c}`);
for (const x of warnings) console.log(`  warning    ${x}`);
for (const x of errors) console.log(`  ERROR      ${x}`);
if (errors.length) { console.log(`${errors.length} errors. Nothing written.`); process.exit(1); }
if (checkOnly) { console.log('Check passed.'); process.exit(0); }

// ---------- Write ----------
const bundle = { curriculum: cur, principles, choices, decisions, aliases, videos, leverage, suggestedOrder: order, builtAt: new Date().toISOString().slice(0, 10) };
writeFileSync(join(W, 'data.js'), `// Generated by workbook/build.mjs from workbook/data/. Do not edit by hand.\nwindow.WORKBOOK = ${JSON.stringify(bundle)};\n`);
const shell = n => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Video ${n}: ${byN[n].title.replace(/[<&"]/g, '')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,750&family=IBM+Plex+Mono:wght@400;500&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;1,7..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../workbook.css">
</head>
<body data-video="${n}">
<nav class="tabs" aria-label="Workbook sections"><a href="../core.html" aria-current="page">Workbook</a><a href="../harness.html">Harness</a></nav>
<main class="sheet" id="sheet"></main>
<script src="../data.js"></script>
<script src="../watch.js"></script>
<script src="../common.js"></script>
<script src="../flow.js"></script>
<script src="../video.js"></script>
</body>
</html>
`;
for (let n = 1; n <= 50; n++) writeFileSync(join(W, `videos/${pad(n)}.html`), shell(n));
console.log('Wrote workbook/data.js and 50 pages in workbook/videos/.');
