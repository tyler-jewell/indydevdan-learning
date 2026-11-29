// Renders the core: overall progress, the build order, conflicts, the decision ledger, and the implementation chain.
window.WBX.ready.then(() => {
  const { decisionControl, consequences, watchedPct, WB, pad, D, V, C, phaseOf, AGENT_STEPS, OUR_STEPS, progress, impls, implsFor, rung, el, GLYPH, MARK, svg, verdict, note, bar, stepDots, copyButton } = window.WBX;
  const RUNGS = [
    { name: 'Heard', text: 'A video or Tyler named it.' },
    { name: 'Decided', text: 'Marked will use, will not use, or not decided. An agent may propose; only Tyler confirms.' },
    { name: 'Built', text: 'An implementation that builds it exists, and its check passes.' },
    { name: 'Tried', text: 'Tyler ran the check himself and saw it work.' },
    { name: 'Trusted', text: 'The check has passed on three separate days.' }
  ];
  const sheet = document.getElementById('sheet');
  const page = n => `videos/${pad(n)}.html`;
  const P = progress();
  const decisions = WB.decisions;
  const waiting = decisions.filter(d => d.decidedBy === 'agent');
  const challenges = decisions.flatMap(d => (d.touchedBy || []).filter(t => t.challenge).map(t => ({ d, t })));
  const updated = WB.builtAt || '';

  // Title block
  const tb = el('dl', { class: 'title-block' });
  [['Sheet', 'The core'], ['Done', `${P.oursPct}%`], ['Agent prep', `${P.agentPct}%`], ['Decisions', decisions.length], ['Waiting for Tyler', waiting.length]]
    .forEach(([k, v]) => tb.append(el('div', {}, el('dt', {}, k), el('dd', {}, String(v)))));
  sheet.append(tb);

  sheet.append(el('header', { class: 'intro' },
    el('h1', {}, 'The core'),
    el('p', { class: 'lede' }, 'What the harness stands on. Each video adds decisions and one small implementation that builds on the last. Videos 1 to 10 build the core, 11 to 36 extend it, and 37 to 50 scale it. When all 50 are done, this sheet is the system.'),
    el('p', { class: 'lede' }, `Each decision is made once, in the video that raises it. Later videos revisit it or challenge it, never re-decide it. ${waiting.length} of ${decisions.length} decisions were proposed by an agent and count only when Tyler confirms them.`)));

  // Core principles
  const PR = WB.principles.principles;
  const byP = id => decisions.filter(d => d.principle === id);
  const implByP = id => impls.filter(i => i.principle === id);
  sheet.append(note('Core principles', 'Ten things the system does in a world-class way with minimal code and config. Every decision rolls up to exactly one. Each is tested by the internal benchmark, which also picks the best model for its tasks.'));
  const unplaced = decisions.filter(d => !d.principle).length;
  const plist = el('ol', { class: 'principles' }, PR.map(p => {
    const ds = byP(p.id), im = implByP(p.id);
    const built = im.filter(i => i.status !== 'specified').length;
    const body = el('div', { class: 'pr-body', hidden: true },
      el('p', {}, el('b', {}, 'First principle. '), p.principle),
      el('p', {}, el('b', {}, 'Covers. '), p.includes),
      el('p', {}, el('b', {}, 'Not this. '), p.excludes),
      el('p', {}, el('b', {}, 'Minimal footprint. '), p.budget),
      el('div', { class: 'proof unbuilt' }, el('h4', {}, 'Benchmark, not run yet'),
        el('p', {}, p.benchmark.measures),
        el('p', { class: 'prow-help' }, p.benchmark.modelTask ? `Model task: ${p.benchmark.modelTask}` : 'No model task; this is a system property.'),
        el('p', { class: 'prow-help' }, `Bar: ${p.benchmark.bar}`)),
      el('p', {}, el('a', { href: '#h-ledger', 'data-principle': p.id, class: 'pr-filter' }, `Show the ${ds.length} decisions under ${p.id}`)));
    const btn = el('button', { type: 'button', class: 'pr-head', 'aria-expanded': 'false' },
      el('span', { class: 'pr-id' }, p.id), el('span', { class: 'pr-name' }, p.name), el('span', { class: 'pr-promise' }, p.promise),
      el('span', { class: 'pr-stats' }, `${ds.filter(d => d.mark === 'use').length} use · ${ds.filter(d => d.mark === 'open').length} open · ${ds.filter(d => d.mark === 'refuse').length} refused · ${im.length} implementations, ${built} built`));
    btn.addEventListener('click', () => { body.hidden = !body.hidden; btn.setAttribute('aria-expanded', String(!body.hidden)); });
    return el('li', { id: p.id }, btn, body);
  }));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-principles' },
    el('h2', { id: 'h-principles' }, WB.principles.title), plist,
    unplaced ? el('p', { class: 'prow-help', style: 'margin-top:10px' }, `${unplaced} decisions are not placed under a principle yet.`) : el('p', { class: 'prow-help', style: 'margin-top:10px' }, 'Every decision is placed under exactly one principle.')));

  // Progress
  sheet.append(note('Progress', 'Done counts what Tyler and the system have finished. Agent prep counts what an agent has made ready for him.'));
  const prow = (label, pct, n, total, help) => el('div', { class: 'prow' },
    el('div', { class: 'prow-head' }, el('span', { class: 'prow-label' }, label), el('span', { class: 'prow-pct' }, `${pct}%`)),
    bar(pct, label), el('p', { class: 'prow-help' }, /minutes/.test(help) ? `${n} of ${total} ${help}` : `${n} of ${total} steps. ${help}`));
  const phaseRows = WB.curriculum.phases.map(ph => {
    const ns = []; for (let n = ph.videos[0]; n <= ph.videos[1]; n++) ns.push(n);
    const p = progress(ns);
    return el('tr', {},
      el('th', { scope: 'row' }, `${ph.name}`, el('span', { class: 'feeds' }, `Videos ${ph.videos[0]}–${ph.videos[1]}`)),
      el('td', {}, `${p.oursPct}%`), el('td', {}, `${p.agentPct}%`));
  });
  const totalS = WB.curriculum.videos.reduce((a, c) => a + c.duration_s, 0);
  const seenS = WB.curriculum.videos.reduce((a, c) => a + c.duration_s * watchedPct(c.n) / 100, 0);
  const watchPct = Math.round(100 * seenS / totalS);
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-progress' },
    el('h2', { id: 'h-progress' }, 'How far along'),
    el('div', { class: 'progress' },
      prow('Watched', watchPct, Math.round(seenS / 60), Math.round(totalS / 60), 'minutes, tracked in this browser as you play videos on their pages.'),
      prow('Done', P.oursPct, P.ours, P.oursTotal, `Per video: ${OUR_STEPS.map(s => s.name.toLowerCase()).join(', ')}.`),
      prow('Agent prep', P.agentPct, P.agent, P.agentTotal, `Per video: ${AGENT_STEPS.map(s => s.name.toLowerCase()).join(', ')}.`)),
    el('table', { class: 'index phases' },
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Phase'), el('th', { scope: 'col' }, 'Done'), el('th', { scope: 'col' }, 'Agent prep'))),
      el('tbody', {}, phaseRows))));

  // Build order
  sheet.append(note('Build order', 'Every video in watch order. Each implementation builds on earlier ones. The first three dots are agent prep, the last four are Tyler and the system.'));
  const map = el('div', { class: 'phase-map' });
  WB.curriculum.phases.forEach(ph => {
    const cells = [];
    for (let n = ph.videos[0]; n <= ph.videos[1]; n++) {
      const v = V(n), c = C[n];
      cells.push(el('li', {}, el('a', { href: page(n), class: 'cell' + (v?.readByAgent ? ' filled' : '') },
        el('span', { class: 'cell-n' }, n),
        el('span', { class: 'cell-name' }, v?.name || c.title),
        v?.implementation ? el('span', { class: 'cell-impl' }, `${v.implementation.id} ${v.implementation.title}`) : null,
        stepDots(v, n),
        watchedPct(n) ? el('span', { class: 'cell-watch', title: `${watchedPct(n)}% watched in this browser` }, el('span', { style: `width:${watchedPct(n)}%` })) : null)));
    }
    map.append(el('div', { class: 'phase' }, el('h3', {}, ph.name, el('span', { class: 'feeds' }, `Videos ${ph.videos[0]}–${ph.videos[1]}`)), el('ol', { class: 'cells' }, cells)));
  });
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-order' }, el('h2', { id: 'h-order' }, 'Build order'), map));

  // Decide first: the hierarchy
  const lev = WB.leverage || {};
  const kidsOf = id => decisions.filter(d => d.parent === id);
  const WEIGHT = { hard: 3, medium: 2, easy: 1 };
  const roots = decisions.filter(d => !d.parent && d.mark !== 'refuse' && (lev[d.id] || 0) > 0)
    .sort((a, b) => (WEIGHT[b.difficulty] || 1) * (1 + (lev[b.id] || 0)) - (WEIGHT[a.difficulty] || 1) * (1 + (lev[a.id] || 0)) || a.id.localeCompare(b.id));
  const REL = { settles: 'settled by it', moots: 'moot if it says no', refines: 'a detail under it' };
  const tree = (d, depth) => el('li', {},
    el('a', { href: '#' + d.id }, el('span', { class: 'did' }, d.id), d.short),
    el('span', { class: 'tree-meta' }, [d.difficulty ? ` ${d.difficulty}` : '', d.principle ? ` · ${d.principle}` : '', d.relation && depth ? ` · ${REL[d.relation]}` : '', lev[d.id] ? ` · removes ${lev[d.id]}` : ''].join('')),
    kidsOf(d.id).length && depth < 4 ? el('ul', {}, kidsOf(d.id).map(k => tree(k, depth + 1))) : null);
  sheet.append(note('Decide first', 'Decisions whose answer settles or removes others. Hard ones with the most below them come first.'));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-first' },
    el('h2', { id: 'h-first' }, 'Decide first'),
    roots.length ? el('ol', { class: 'tree' }, roots.slice(0, 15).map(r => tree(r, 0)))
      : el('p', {}, 'The hierarchy is not mapped yet. Each decision needs a parent before this list can rank them.'),
    roots.length > 15 ? el('p', { class: 'prow-help' }, `${roots.length - 15} more root decisions with dependents are in the ledger.`) : null));

  // Suggested order
  const sug = WB.suggestedOrder || [];
  if (sug.length && roots.length) {
    sheet.append(note('Suggested order', 'A proposal. Tyler owns the watch order. This one brings videos with high-leverage decisions forward, and never puts a video before an implementation it builds on.'));
    const moved = sug.filter((s, i) => s.n !== i + 1).length;
    sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-sug' },
      el('h2', { id: 'h-sug' }, 'Suggested order'),
      el('p', { class: 'prow-help' }, `${moved} of 50 videos move.`),
      el('ol', { class: 'sug' }, sug.map((s, i) => {
        const delta = s.n - (i + 1);
        return el('li', {}, el('a', { href: page(s.n) }, `${s.n}. ${V(s.n)?.name || C[s.n].title}`),
          el('span', { class: 'tree-meta' }, delta > 0 ? ` up ${delta}` : delta < 0 ? ` down ${-delta}` : ' stays', s.score ? ` · leverage ${s.score}` : ''));
      }))));
  }

  // Conflicts
  sheet.append(note('Conflicts', 'A later video that disagrees with an earlier decision records a challenge here instead of deciding again.'));
  const openSlots = Object.entries(decisions.reduce((a, d) => { if (d.slot) (a[d.slot] ||= []).push(d); return a; }, {}))
    .filter(([, ds]) => !ds.some(d => d.mark === 'use') && ds.length > 1);
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-conflicts' },
    el('h2', { id: 'h-conflicts' }, 'To resolve'),
    challenges.length || openSlots.length
      ? el('ul', { class: 'code-refs' },
          challenges.map(({ d, t }) => el('li', {}, el('a', { href: '#' + d.id }, `${d.id} ${d.short}`), el('p', {}, `Challenged by `, el('a', { href: page(t.n) }, `video ${t.n}`), `: ${t.note}`))),
          openSlots.map(([slot, ds]) => el('li', {}, el('strong', {}, `Open choice: ${slot}`), el('p', {}, 'Candidates: ', ds.map((d, i) => [i ? ', ' : '', el('a', { href: '#' + d.id }, `${d.id} ${d.short}`)])))))
      : el('p', {}, 'Nothing to resolve. No video has challenged an earlier decision.')));

  // Decision ledger
  sheet.append(note('Decision ledger', 'One row per decision, grouped by the video that raised it. Select a row for the full decision.'));
  const filters = [
    ['all', 'All', () => true], ['waiting', 'Waiting for Tyler', d => d.decidedBy === 'agent'], ['mine', 'Chosen by Tyler', d => d.decidedBy === 'tyler'],
    ['use', 'Will use', d => d.mark === 'use'], ['refuse', 'Do not use', d => d.mark === 'refuse'],
    ['open', 'Not sure yet', d => d.mark === 'open'], ['other', 'Other', d => d.mark === 'other'], ['challenged', 'Challenged', d => (d.touchedBy || []).some(t => t.challenge)]
  ];
  const filterBar = el('div', { class: 'filters', role: 'group', 'aria-label': 'Filter decisions' });
  const table = el('table', { class: 'chart' });
  table.append(el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Decision'), RUNGS.map(r => el('th', { scope: 'col' }, r.name)))));
  const PROPOSED_RING = '<circle cx="11" cy="11" r="10" fill="none" stroke="var(--blue)" stroke-width="1.2" stroke-dasharray="2.5 2"/>';
  let delay = 0;
  const cell = (d, i) => {
    const r = rung(d), closed = d.mark !== 'use', agent = d.decidedBy === 'agent', lab = RUNGS[i].name + ': ';
    if (i === 1) {
      const ring = agent ? PROPOSED_RING : '';
      const why = agent ? ', proposed by an agent' : '';
      if (d.mark === 'refuse') return svg(ring + GLYPH.refuse, lab + 'will not use' + why);
      if (d.mark === 'open') return svg(ring + GLYPH.open, lab + 'not sure yet' + why);
      if (d.mark === 'other') return svg(ring + GLYPH.other, lab + 'other' + why);
      return svg(ring + `<circle class="ink" style="--d:${(delay += 12)}ms" cx="11" cy="11" r="${agent ? 4.5 : 7}" fill="var(--blue)"/>`, lab + 'reached' + why);
    }
    if (i === 0 || i <= r) return svg(`<circle class="ink" style="--d:${(delay += 12)}ms" cx="11" cy="11" r="7" fill="var(--blue)"/>`, lab + 'reached');
    if (closed) return svg('<path d="M8 11h6" stroke="var(--ink-faint)" stroke-width="1.5"/>', lab + 'not applicable');
    if (i === r + 1) return svg('<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 2.5"/>', lab + 'next to earn');
    return svg('<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink-faint)" stroke-width="1.2"/>', lab + 'not yet');
  };
  const detail = d => {
    const by = implsFor(d.id);
    const box = el('div', { class: 'ddetail' },
      el('p', { class: 'dq' }, d.question),
      el('p', { class: 'da' }, d.answer),
      el('p', {}, d.why),
      el('dl', { class: 'facts' },
        el('div', {}, el('dt', {}, 'Mark'), el('dd', { class: d.mark }, MARK[d.mark])),
        el('div', {}, el('dt', {}, 'Decided by'), el('dd', { class: d.decidedBy === 'agent' ? 'proposed' : null }, d.decidedBy === 'agent' ? 'An agent, waiting for Tyler' : 'Tyler')),
        el('div', {}, el('dt', {}, 'Raised in'), el('dd', {}, d.introducedIn ? el('a', { href: page(d.introducedIn) }, `Video ${d.introducedIn}`) : 'Before watching')),
        d.slot ? el('div', {}, el('dt', {}, 'Choice'), el('dd', {}, d.slot)) : null,
        el('div', {}, el('dt', {}, 'Principle'), el('dd', {}, d.principle ? el('a', { href: '#' + d.principle }, `${d.principle} ${WB.principles.principles.find(p => p.id === d.principle).name}`) : 'Not placed yet')),
        d.parent ? el('div', {}, el('dt', {}, 'Depends on'), el('dd', {}, el('a', { href: '#' + d.parent }, d.parent), ` (${d.relation})`)) : null,
        d.difficulty ? el('div', {}, el('dt', {}, 'Difficulty'), el('dd', {}, d.difficulty)) : null),
      (d.merged || []).length ? el('div', {}, el('p', { class: 'dq' }, 'Includes'), el('ul', { class: 'dcard-incl' }, d.merged.map(m => el('li', {}, el('b', {}, m.short + '. '), m.answer || m.question, el('span', { class: 'feeds' }, `Was ${m.id}, raised in video ${m.introducedIn}`))))) : null,
      (d.touchedBy || []).length ? el('ul', { class: 'log' }, d.touchedBy.map(t => el('li', {},
        el('span', {}, el('a', { href: page(t.n) }, `Video ${t.n}`)), el('span', { class: t.challenge ? 'fail' : null }, (t.challenge ? 'Challenge. ' : 'Revisited. ') + t.note)))) : null);
    if (d.what) box.insertBefore(el('p', {}, d.what), box.children[1]);
    const cons = consequences(d);
    if (cons.length) box.append(el('dl', { class: 'dcard-facts' }, cons.map(([k, val]) => el('div', {}, el('dt', {}, k), el('dd', {}, val)))));
    box.append(decisionControl(d, () => repaint(d)));
    if (d.mark === 'use') {
      const proof = el('div', { class: 'proof' + (rung(d) < 2 ? ' unbuilt' : '') },
        el('h4', {}, rung(d) < 2 ? 'Not built yet' : 'Try it'), el('p', {}, d.proof),
        by.length ? el('p', { class: 'prow-help' }, 'Built by ', by.map((i, k) => [k ? ', ' : '', el('a', { href: page(i.n) }, `${i.id} ${i.title}`)])) : el('p', { class: 'prow-help' }, 'No implementation builds this yet.'));
      if (d.check) { const code = el('code', {}, d.check); proof.append(el('div', { class: 'cmd' }, code, copyButton(d.check, code))); }
      box.append(proof);
    }
    return box;
  };
  const rowOf = {};
  const repaint = d => {
    const tr = rowOf[d.id]; if (!tr) return;
    tr.classList.toggle('refused', d.mark === 'refuse');
    [...tr.querySelectorAll('td')].forEach((td, i) => td.replaceChildren(cell(d, i)));
  };
  const groups = {};
  decisions.forEach(d => (groups[d.introducedIn] ||= []).push(d));
  const rows = [];
  Object.keys(groups).map(Number).sort((a, b) => a - b).forEach(n => {
    const tbody = el('tbody', { class: 'group', 'data-group': n });
    tbody.append(el('tr', {}, el('th', { scope: 'rowgroup', colspan: 6 },
      n === 0 ? 'Decided before watching' : el('a', { href: page(n) }, `Video ${n}: ${V(n)?.name || C[n].title}`),
      n ? el('span', { class: 'group-phase' }, ` ${phaseOf(n).name}`) : null)));
    groups[n].forEach(d => {
      const tr = el('tr', { class: 'row' + (d.mark === 'refuse' ? ' refused' : ''), id: d.id },
        el('th', { scope: 'row' }, el('button', { class: 'rowbtn', type: 'button', 'aria-expanded': 'false', 'aria-controls': d.id + '-x' }, el('span', { class: 'did' }, d.id), d.short)),
        RUNGS.map((_, i) => el('td', {}, cell(d, i))));
      const xr = el('tr', { class: 'xrow', id: d.id + '-x', hidden: true }, el('td', { colspan: 6 }, detail(d)));
      tr.querySelector('.rowbtn').addEventListener('click', e => {
        const open = xr.hidden; xr.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open));
      });
      tbody.append(tr, xr);
      rows.push({ d, tr, xr, tbody });
      rowOf[d.id] = tr;
    });
    table.append(tbody);
  });
  const applyFilter = key => {
    const test = /^P\d+$/.test(key) ? (d => d.principle === key) : filters.find(f => f[0] === key)[2];
    rows.forEach(r => { const show = test(r.d); r.tr.hidden = !show; if (!show) r.xr.hidden = true; });
    table.querySelectorAll('tbody.group').forEach(tb => { tb.hidden = !rows.some(r => r.tbody === tb && !r.tr.hidden); });
    filterBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === key)));
    pSelect.value = /^P\d+$/.test(key) ? key : '';
  };
  const pSelect = el('select', { class: 'pselect', 'aria-label': 'Show one core principle' },
    el('option', { value: '' }, 'All principles'), WB.principles.principles.map(p => el('option', { value: p.id }, `${p.id} ${p.name}`)));
  pSelect.addEventListener('change', () => applyFilter(pSelect.value || 'all'));
  document.addEventListener('click', e => { const a = e.target.closest('.pr-filter'); if (a) applyFilter(a.dataset.principle); });
  filters.forEach(([key, label, test]) => {
    const b = el('button', { type: 'button', 'data-f': key, 'aria-pressed': key === 'all' ? 'true' : 'false' }, `${label} `, el('span', { class: 'count' }, decisions.filter(test).length));
    b.addEventListener('click', () => applyFilter(key));
    filterBar.append(b);
  });
  const key = el('div', { class: 'key' },
    el('span', {}, svg(GLYPH.use), 'Reached'),
    el('span', {}, svg(PROPOSED_RING + '<circle cx="11" cy="11" r="4.5" fill="var(--blue)"/>'), 'Proposed by an agent'),
    el('span', {}, svg('<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="3 2.5"/>'), 'Next to earn'),
    el('span', {}, svg(GLYPH.open), 'Not decided'),
    el('span', {}, svg(GLYPH.refuse), 'Will not use'));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-ledger' },
    el('h2', { id: 'h-ledger' }, 'Decisions'), filterBar, pSelect, el('div', { class: 'chart-wrap' }, table), key));

  // Open a decision named in the URL hash.
  const openHash = () => {
    const want = location.hash.slice(1), id = (WB.aliases || {})[want] || want;
    const r = rows.find(r => r.d.id === id);
    if (r) { applyFilter('all'); r.xr.hidden = false; r.tr.querySelector('.rowbtn').setAttribute('aria-expanded', 'true'); r.tr.scrollIntoView({ block: 'start' }); }
  };
  addEventListener('hashchange', openHash);

  // Ladder
  sheet.append(note('How trust is earned', 'The same five steps for every decision. Nothing skips a step.'));
  sheet.append(el('section', { class: 'block' },
    el('h2', {}, 'The ladder'),
    el('ol', { class: 'ladder' }, RUNGS.map(r => el('li', {}, el('b', {}, r.name), el('p', {}, r.text)))),
    el('p', { class: 'prow-help', style: 'margin-top:16px;max-width:40em' }, 'A decision marked will not use or not decided stops at Decided. It stays on the sheet so the reason is not lost.')));

  // Implementation chain
  sheet.append(note('Implementations', 'One per video. Each names what it builds on, so the system grows in order.'));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-impl' },
    el('h2', { id: 'h-impl' }, 'What gets built'),
    impls.length ? el('table', { class: 'index' },
      el('thead', {}, el('tr', {}, ['Id', 'Implementation', 'Builds on', 'Status'].map(h => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, impls.sort((a, b) => a.n - b.n).map(i => el('tr', {},
        el('td', { class: 'at' }, el('a', { href: page(i.n) }, i.id)),
        el('td', { class: 'item' }, i.title, el('span', { class: 'feeds' }, phaseOf(i.n).name)),
        el('td', { class: 'why' }, (i.dependsOn || []).length ? i.dependsOn.join(', ') : 'Nothing. This is the start.'),
        el('td', {}, i.status === 'specified' ? 'Specified' : i.status === 'built' ? 'Built' : 'Tried')))))
      : el('p', {}, 'No implementations specified yet.')));

  sheet.append(el('footer', { class: 'main-col' },
    el('p', {}, 'Rendered from ', el('code', {}, 'workbook/data/'), ' through ', el('code', {}, 'workbook/build.mjs'), ', which refuses to build when a decision is made twice, two will-use answers fill the same choice, or an implementation builds on a later one.')));

  if (location.hash) openHash();
});
