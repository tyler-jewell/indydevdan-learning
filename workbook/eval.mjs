// Runs the probes for one harness component, records the result, then asks a local model to verify it.
//   bun workbook/eval.mjs stack-now
// A component is validated only by a passing "verify" record from a local model (see build.mjs).
// If no local model answers, the verify record says "blocked" and why. Nothing is ever marked passed by hand.
import { readFileSync, appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = dirname(fileURLToPath(import.meta.url));
const id = process.argv[2] || 'stack-now';
const harness = JSON.parse(readFileSync(join(W, 'data/harness.json'), 'utf8'));
const comp = harness.components.find(c => c.id === id);
if (!comp) { console.error(`Unknown component ${id}.`); process.exit(2); }
const models = JSON.parse(readFileSync(join(W, 'data/models.json'), 'utf8')).models.filter(m => m.local && m.url && m.roles.includes('verify'));
const file = join(W, 'data/evals', `${id}.jsonl`);
mkdirSync(dirname(file), { recursive: true });
const record = r => { appendFileSync(file, JSON.stringify({ at: new Date().toISOString(), component: id, ...r }) + '\n'); return r; };

let probes;
const probeFile = join(W, 'probes', `${id}.mjs`);
if (!existsSync(probeFile)) { console.error(`No probes written for ${id} yet.`); process.exit(3); }
({ run: probes } = await import(probeFile));
const results = await probes();
const counts = results.reduce((a, p) => ((a[p.status] = (a[p.status] || 0) + 1), a), {});
record({ kind: 'probe', model: null, host: 'this Mac', verdict: 'observed', summary: Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', '), probes: results });
console.log(`probe: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ')}`);

// Verify: only a local model may do this, and only if it actually answered the probe.
const answered = results.find(p => p.id === 'model-answers')?.status === 'works';
if (!models.length) { record({ kind: 'verify', model: null, verdict: 'blocked', summary: 'No local model has an address yet (data/models.json).' }); console.log('verify: blocked, no local model address'); process.exit(0); }
for (const m of models) {
  if (m.host === 'this Mac' && !answered) { record({ kind: 'verify', model: m.id, host: m.host, verdict: 'blocked', summary: 'The model did not answer the probe prompt, so verification was not attempted.' }); console.log(`verify: blocked (${m.id} did not answer)`); continue; }
  const evidence = JSON.stringify(results.map(({ id: i, status, detail }) => ({ i, status, detail })));
  const t = performance.now();
  try {
    const r = await fetch(`${m.url}/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ model: m.id, temperature: 0, max_tokens: 120, messages: [{ role: 'system', content: 'You verify evidence. Reply with PASS or FAIL on the first line, then one sentence of reasons.' }, { role: 'user', content: `Rubric: ${comp.rubric}\n\nEvidence:\n${evidence}` }] }) });
    const text = (await r.json()).choices?.[0]?.message?.content?.trim() ?? '';
    const verdict = /^PASS\b/i.test(text) ? 'pass' : /^FAIL\b/i.test(text) ? 'fail' : 'blocked';
    record({ kind: 'verify', model: m.id, host: m.host, verdict, summary: text.split('\n').slice(0, 2).join(' ').slice(0, 300), ms: Math.round(performance.now() - t) });
    console.log(`verify: ${verdict} (${m.id})`);
  } catch (e) { record({ kind: 'verify', model: m.id, host: m.host, verdict: 'blocked', summary: `no answer: ${e.name}` }); console.log(`verify: blocked (${m.id}, no answer)`); }
}
