// Shared helpers and progress math for the workbook pages. Data comes from data.js (window.WORKBOOK).
(() => {
  const WB = window.WORKBOOK;
  const pad = n => String(n).padStart(2, '0');
  const D = Object.fromEntries(WB.decisions.map(d => [d.id, d]));
  const V = n => WB.videos[n] || null;
  const C = Object.fromEntries(WB.curriculum.videos.map(v => [v.n, v]));
  const phaseOf = n => WB.curriculum.phases.find(p => n >= p.videos[0] && n <= p.videos[1]);

  // Steps per video. The agent can do the first three; the last four are Tyler's and the system's.
  const AGENT_STEPS = [
    { key: 'read', name: 'Read', test: v => !!v?.readByAgent },
    { key: 'decisions', name: 'Decisions proposed', test: v => !!v && ((v.decisions?.introduces || []).length + (v.decisions?.touches || []).length) > 0 },
    { key: 'spec', name: 'Implementation specified', test: v => !!v?.implementation }
  ];
  const OUR_STEPS = [
    { key: 'watched', name: 'Watched by Tyler', test: v => !!v?.watchedByTyler },
    { key: 'confirmed', name: 'Decisions confirmed', test: v => !!v?.confirmedByTyler },
    { key: 'built', name: 'Built', test: v => ['built', 'tried'].includes(v?.implementation?.status) },
    { key: 'tried', name: 'Tried by Tyler', test: v => v?.implementation?.status === 'tried' }
  ];
  const progress = (ns = WB.curriculum.videos.map(v => v.n)) => {
    const count = steps => ns.reduce((a, n) => a + steps.filter(s => s.test(V(n))).length, 0);
    const agent = count(AGENT_STEPS), ours = count(OUR_STEPS);
    return {
      agent, agentTotal: ns.length * AGENT_STEPS.length, agentPct: Math.round(100 * agent / (ns.length * AGENT_STEPS.length)),
      ours, oursTotal: ns.length * OUR_STEPS.length, oursPct: Math.round(100 * ours / (ns.length * OUR_STEPS.length))
    };
  };

  // Implementations and decision rungs: 0 heard, 1 decided, 2 built, 3 tried, 4 trusted.
  const impls = Object.values(WB.videos).filter(v => v.implementation).map(v => ({ n: v.n, ...v.implementation }));
  const implsFor = id => impls.filter(i => (i.implements || []).includes(id));
  const rung = d => {
    if (d.mark !== 'use') return 1;
    const by = implsFor(d.id);
    const built = d.built || (by.length && by.some(i => ['built', 'tried'].includes(i.status)));
    const tried = (d.tried || []).length || by.some(i => i.status === 'tried');
    if ((d.tried || []).length >= 3) return 4;
    if (tried) return 3;
    if (built) return 2;
    return 1;
  };

  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v; else n.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  };
  const GLYPH = {
    use: '<circle cx="11" cy="11" r="7" fill="var(--blue)"/>',
    refuse: '<path d="M5 5l12 12M17 5L5 17" stroke="var(--red)" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    open: '<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M11 4a7 7 0 0 1 0 14z" fill="var(--ink-soft)"/>'
  };
  const MARK = { use: 'Will use', refuse: 'Will not use', open: 'Not decided' };
  // Only fixed SVG strings from this file are ever passed in here.
  const svg = (inner, label, size = 22) => {
    const s = el('span', { class: 'mark', role: label ? 'img' : null, 'aria-label': label || null, 'aria-hidden': label ? null : 'true' });
    s.innerHTML = `<svg viewBox="0 0 22 22" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;
    return s;
  };
  const verdict = m => el('span', { class: 'verdict ' + m }, svg(GLYPH[m], null, 18), MARK[m]);
  const note = (title, text) => el('p', { class: 'margin-note' }, el('strong', {}, title), text);
  const bar = (pct, label) => el('div', { class: 'bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label },
    el('div', { class: 'bar-fill', style: `width:${pct}%` }));
  const stepDots = v => el('span', { class: 'steps' },
    AGENT_STEPS.map(s => el('i', { class: 'agent' + (s.test(v) ? ' on' : ''), title: s.name })),
    el('i', { class: 'gap', 'aria-hidden': 'true' }),
    OUR_STEPS.map(s => el('i', { class: 'ours' + (s.test(v) ? ' on' : ''), title: s.name })));
  const copyButton = (text, code) => {
    const btn = el('button', { class: 'copy', type: 'button' }, 'Copy');
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
      catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Selected'; }
      setTimeout(() => (btn.textContent = 'Copy'), 1600);
    });
    return btn;
  };

  window.WBX = { WB, pad, D, V, C, phaseOf, AGENT_STEPS, OUR_STEPS, progress, impls, implsFor, rung, el, GLYPH, MARK, svg, verdict, note, bar, stepDots, copyButton };
})();
