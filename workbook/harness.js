// The Harness tab: every component of the harness, in order from foundation to extensive, with the latest
// eval evidence for each. Everything shown comes from the server (data/harness.json plus data/evals/*.jsonl).
// A component is validated only when a local model's latest verify record says pass.
(() => {
  const sheet = document.getElementById('sheet');
  const i = location.pathname.indexOf('/workbook/');
  const base = location.protocol.startsWith('http') && i >= 0 ? location.pathname.slice(0, i) + '/workbook/api/' : null;
  const NS = 'http://www.w3.org/2000/svg';

  const h = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v); }
    for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  };
  const s = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v); if (parent) parent.append(n); return n; };

  // Bottom layer is the foundation. Each layer lists the probe ids it shows.
  const LAYERS = [
    { name: 'This Mac', ids: ['machine'] },
    { name: 'Runtimes', ids: ['container', 'bun', 'node', 'git', 'wrangler', 'cloudflared'] },
    { name: 'Local model', ids: ['model-router', 'model-file', 'model-answers'] },
    { name: 'Checks', ids: ['tsc-cli', 'tsc-lsp', 'tsls', 'biome'] },
    { name: 'Hooks', ids: ['hooks'] },
    { name: 'Harnesses', ids: ['claude', 'grok', 'pi'] }
  ];
  const PHASE = { in: 'In the loop', near: 'Near the loop', out: 'Out of the loop', zte: 'Zero touch' };
  const cut = (t, n) => (t.length > n ? t.slice(0, n - 1) + '…' : t);
  const wrap = (t, n) => { const out = []; let line = ''; for (const w of t.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } out.push(line); return out.slice(0, 2).map(l => cut(l, n + 2)); };

  function stack(probes) {
    const by = Object.fromEntries(probes.map(p => [p.id, p]));
    const W = 920, LH = 96, GAP = 12, PAD = 16, LABEL = 150;
    const H = LAYERS.length * (LH + GAP) - GAP + PAD * 2;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'stack', role: 'img', 'aria-label': 'What the harness runs today, from this Mac at the bottom up to the harnesses at the top' });
    LAYERS.forEach((layer, k) => {
      const y = H - PAD - (k + 1) * LH - k * GAP;
      s('text', { x: PAD, y: y + 22, class: 'stack-name' }, svg).textContent = layer.name;
      const x0 = PAD + LABEL, avail = W - x0 - PAD, n = layer.ids.length, bw = (avail - (n - 1) * 8) / n;
      layer.ids.forEach((id, j) => {
        const p = by[id] || { id, label: id, status: 'unprobed', detail: 'No probe has run for this yet.' };
        const g = s('g', { class: `stack-cell st-${p.status}`, transform: `translate(${x0 + j * (bw + 8)},${y})` }, svg);
        s('title', {}, g).textContent = `${p.label}: ${p.status}. ${p.detail}`;
        s('rect', { width: bw, height: LH, rx: 4 }, g);
        s('text', { x: 10, y: 22, class: 'cell-label' }, g).textContent = cut(p.label, Math.max(8, Math.floor(bw / 7)));
        s('text', { x: 10, y: 39, class: 'cell-status' }, g).textContent = p.status;
        wrap(p.detail, Math.max(10, Math.floor(bw / 6.6))).forEach((line, m) => { s('text', { x: 10, y: 57 + m * 15, class: 'cell-detail' }, g).textContent = line; });
      });
    });
    return svg;
  }

  function render(data) {
    const comps = [...data.harness.components].sort((a, b) => a.order - b.order);
    const latest = data.latest || {};
    const titleOf = id => comps.find(c => c.id === id)?.title || id;
    const verdictOf = id => latest[id]?.lastVerify || null;
    const validated = comps.filter(c => verdictOf(c.id)?.verdict === 'pass');
    const probes = latest['stack-now']?.probe?.probes || [];
    const answers = probes.find(p => p.id === 'model-answers');

    sheet.replaceChildren(
      h('header', { class: 'intro' },
        h('h1', {}, 'The harness'),
        h('p', { class: 'lede' }, 'Every part of the harness, in the order it has to be built: the foundation first, then what sits on it. A part is validated only when a local model has passed an eval for it. Nothing here is set by hand.'),
        h('p', { class: 'lede' }, `${validated.length} of ${comps.length} validated. ${probes.length ? `${probes.length} things measured on this Mac.` : 'Nothing measured yet.'}`)),
      h('section', { class: 'block', 'aria-labelledby': 'h-ladder' },
        h('h2', { id: 'h-ladder' }, 'The ladder'),
        h('ol', { class: 'ladder' }, (data.harness.ladder || []).map(step => h('li', {},
          h('b', {}, step.name),
          h('p', {}, step.dan),
          h('p', { class: 'prow-help' }, `${comps.filter(c => c.phase === step.id && verdictOf(c.id)?.verdict === 'pass').length} of ${comps.filter(c => c.phase === step.id).length} validated`))))),
      h('section', { class: 'block', 'aria-labelledby': 'h-parts' },
        h('h2', { id: 'h-parts' }, 'In order'),
        h('p', { class: 'prow-help' }, data.harness.rule),
        h('div', { class: 'hlist' }, comps.map(c => card(c, verdictOf(c.id), titleOf, c.id === 'stack-now' ? stack(probes) : null)))),
      h('section', { class: 'block', 'aria-labelledby': 'h-models' },
        h('h2', { id: 'h-models' }, 'Local models'),
        h('ul', { class: 'code-refs' }, (data.models || []).map(m => h('li', {},
          h('code', {}, m.id), ` on ${m.host}`,
          h('p', {}, `${m.note} `, h('b', {}, answers ? (answers.status === 'works' ? 'Answering.' : 'Not answering.') : 'Not measured yet.')))))));
  }

  function card(c, v, titleOf, graphic) {
    const pill = v?.verdict === 'pass' ? h('span', { class: 'pill ok' }, 'Validated by a local model')
      : v?.verdict === 'blocked' ? h('span', { class: 'pill blocked' }, 'Blocked')
      : v?.verdict === 'fail' ? h('span', { class: 'pill fail' }, 'Failed')
      : h('span', { class: 'pill none' }, 'Not run');
    return h('article', { class: 'hcard', id: c.id },
      h('header', { class: 'hcard-head' }, h('span', { class: 'hn' }, String(c.order)), h('div', {}, h('h3', {}, c.title), h('p', { class: 'hphase' }, PHASE[c.phase])), pill),
      h('p', { class: 'hproves' }, c.proves),
      graphic ? h('div', { class: 'hgraphic' }, graphic, h('p', { class: 'prow-help' }, 'Bottom is the foundation. Each box is one measurement. Hover a box for its full detail.')) : null,
      h('dl', { class: 'hfacts' },
        h('div', {}, h('dt', {}, 'Needs'), h('dd', {}, c.needs.length ? c.needs.map((n, k) => [k ? ', ' : '', h('a', { href: '#' + n }, titleOf(n))]) : 'Nothing before it.')),
        h('div', {}, h('dt', {}, 'Pass only if'), h('dd', {}, c.rubric)),
        c.decisions?.length ? h('div', {}, h('dt', {}, 'Decisions'), h('dd', {}, c.decisions.map((d, k) => [k ? ', ' : '', h('a', { href: `core.html#${d}` }, d)]))) : null),
      h('p', { class: 'hlast' }, v ? [h('b', {}, `Last verify (${v.model || 'no model'}): ${v.verdict}. `), v.summary] : 'No verification has run for this component yet.'));
  }

  async function load() {
    if (!base) { sheet.replaceChildren(h('p', { class: 'lede' }, 'The harness tab reads live eval records from the workbook server. Open it at workbook.localhost.')); return; }
    try { render(await (await fetch(base + 'harness', { cache: 'no-store' })).json()); }
    catch { sheet.replaceChildren(h('p', { class: 'lede' }, 'Could not reach the workbook server.')); }
  }
  if (base) new EventSource(base + 'events').addEventListener('reload', () => location.reload());
  load();
})();
