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
const MIRROR = '/Users/mbp/workspaces/disler/media/youtube/cache';
const checkOnly = process.argv.includes('--check');
const read = p => JSON.parse(readFileSync(join(W, p), 'utf8'));
const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
const pad = n => String(n).padStart(2, '0');
const secs = t => String(t).split(':').reduce((a, x) => a * 60 + Number(x), 0);

const cur = read('data/curriculum.json');
const { decisions } = read('data/decisions.json');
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
  for (const t of d.touchedBy || []) {
    if (!(t.n > d.introducedIn)) err(w, `touched by video ${t.n}, which is not after video ${d.introducedIn}`);
    if (!byN[t.n]) err(w, `touched by unknown video ${t.n}`);
    if (!t.note) err(w, `touch from video ${t.n} needs a note`);
    if (t.challenge && !t.note) err(w, `challenge from video ${t.n} needs a reason`);
  }
}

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

// ---------- Report ----------
const challenges = decisions.flatMap(d => (d.touchedBy || []).filter(t => t.challenge).map(t => `${d.id} challenged by video ${t.n}: ${t.note}`));
console.log(`decisions ${decisions.length}  videos filled ${filled}/50  implementations ${Object.keys(impls).length}  challenges ${challenges.length}`);
for (const c of challenges) console.log(`  challenge  ${c}`);
for (const x of warnings) console.log(`  warning    ${x}`);
for (const x of errors) console.log(`  ERROR      ${x}`);
if (errors.length) { console.log(`${errors.length} errors. Nothing written.`); process.exit(1); }
if (checkOnly) { console.log('Check passed.'); process.exit(0); }

// ---------- Write ----------
const bundle = { curriculum: cur, decisions, videos, builtAt: new Date().toISOString().slice(0, 10) };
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
<main class="sheet" id="sheet"></main>
<script src="../data.js"></script>
<script src="../common.js"></script>
<script src="../video.js"></script>
</body>
</html>
`;
for (let n = 1; n <= 50; n++) writeFileSync(join(W, `videos/${pad(n)}.html`), shell(n));
console.log('Wrote workbook/data.js and 50 pages in workbook/videos/.');
