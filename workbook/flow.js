// One canvas for every demo: draws an implementation's flow (prompt -> steps, loops, forks, checks -> completion)
// and plays it. Usage: WBFlow.render(container, flow, { status }).
// flow = { nodes: [{ id, kind, label, detail, decision? }], edges: [{ from, to, kind?, label?, times? }] }
// node kinds: prompt, code, agent, gate, human, store, complete, fail
// edge kinds: next (default), fork, loop (goes back; taken `times` extra passes), fail (taken only in a failure play)
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const KIND = {
    prompt: 'Prompt', code: 'Code step', agent: 'Agent step', gate: 'Check', human: 'Tyler',
    store: 'Stored', complete: 'Completion', fail: 'Failure'
  };
  const W = 176, H = 96, BW = 140, BH = 54, PAD = 28;
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const s = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    if (parent) parent.append(n);
    return n;
  };
  const h = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(String(k)));
    return n;
  };

  function layout(flow) {
    const byId = Object.fromEntries(flow.nodes.map(n => [n.id, n]));
    const fwd = flow.edges.filter(e => (e.kind || 'next') !== 'loop');
    const rank = {}, order = [];
    const start = flow.nodes.find(n => n.kind === 'prompt') || flow.nodes[0];
    // Longest path rank over forward edges (the flow is a DAG once loops are removed).
    const indeg = Object.fromEntries(flow.nodes.map(n => [n.id, 0]));
    fwd.forEach(e => indeg[e.to]++);
    const q = flow.nodes.filter(n => indeg[n.id] === 0).map(n => n.id);
    flow.nodes.forEach(n => (rank[n.id] = 0));
    while (q.length) {
      const id = q.shift(); order.push(id);
      fwd.filter(e => e.from === id).forEach(e => {
        rank[e.to] = Math.max(rank[e.to], rank[id] + 1);
        if (--indeg[e.to] === 0) q.push(e.to);
      });
    }
    flow.nodes.forEach(n => { if (!order.includes(n.id)) order.push(n.id); });
    // Lanes: a child keeps its parent's lane when free; failures drop to the lane below.
    const lane = {}, used = {};
    const take = (r, want) => { used[r] ||= new Set(); let l = Math.max(0, want); while (used[r].has(l)) l++; used[r].add(l); return l; };
    order.forEach(id => {
      const parents = fwd.filter(e => e.to === id).map(e => e.from).filter(p => lane[p] != null);
      let want = parents.length ? Math.min(...parents.map(p => lane[p])) : 0;
      if (byId[id].kind === 'fail') want += 1;
      lane[id] = take(rank[id], want);
    });
    const ranks = Math.max(...Object.values(rank)) + 1;
    const lanes = Math.max(...Object.values(lane)) + 1;
    const hasLoop = flow.edges.some(e => e.kind === 'loop');
    const top = PAD + (hasLoop ? 44 : 0);
    const pos = Object.fromEntries(flow.nodes.map(n => [n.id, { x: PAD + rank[n.id] * W, y: top + lane[n.id] * H }]));
    return { pos, width: PAD * 2 + (ranks - 1) * W + BW, height: top + PAD + (lanes - 1) * H + BH, start, byId };
  }

  function shape(g, n) {
    const k = n.kind;
    if (k === 'gate') {
      s('path', { class: 'fx-shape', d: `M${BW / 2} 0 L${BW} ${BH / 2} L${BW / 2} ${BH} L0 ${BH / 2} Z` }, g);
    } else if (k === 'prompt') {
      s('rect', { class: 'fx-shape', x: 0, y: 0, width: BW, height: BH, rx: BH / 2 }, g);
    } else if (k === 'complete' || k === 'fail') {
      s('rect', { class: 'fx-shape', x: 0, y: 0, width: BW, height: BH, rx: 4 }, g);
      s('rect', { class: 'fx-inner', x: 4, y: 4, width: BW - 8, height: BH - 8, rx: 2 }, g);
    } else if (k === 'store') {
      s('path', { class: 'fx-shape', d: `M0 8 Q${BW / 2} -6 ${BW} 8 L${BW} ${BH - 8} Q${BW / 2} ${BH + 6} 0 ${BH - 8} Z` }, g);
    } else if (k === 'human') {
      s('rect', { class: 'fx-shape', x: 0, y: 0, width: BW, height: BH, rx: 14 }, g);
    } else {
      s('rect', { class: 'fx-shape', x: 0, y: 0, width: BW, height: BH, rx: k === 'agent' ? 8 : 0 }, g);
    }
    const kind = s('text', { class: 'fx-kind', x: BW / 2, y: 17, 'text-anchor': 'middle' }, g);
    kind.textContent = KIND[k] || k;
    // Wrap the label onto two lines.
    const words = String(n.label).split(/\s+/); const lines = ['']; const max = k === 'gate' ? 14 : 20;
    words.forEach(w => { const cur = lines[lines.length - 1]; if ((cur + ' ' + w).trim().length > max && cur) lines.push(w); else lines[lines.length - 1] = (cur + ' ' + w).trim(); });
    const shown = lines.slice(0, 2); if (lines.length > 2) shown[1] = shown[1].replace(/.?$/, '…');
    shown.forEach((ln, i) => { const t = s('text', { class: 'fx-label', x: BW / 2, y: shown.length === 1 ? 37 : 32 + i * 14, 'text-anchor': 'middle' }, g); t.textContent = ln; });
  }

  function edgePath(e, pos) {
    const a = pos[e.from], b = pos[e.to];
    if (e.kind === 'loop') {
      const sx = a.x + BW / 2, sy = a.y, tx = b.x + BW / 2, ty = b.y;
      const lift = 40;
      return { d: `M${sx} ${sy} C${sx} ${sy - lift} ${tx} ${ty - lift} ${tx} ${ty}`, mx: (sx + tx) / 2, my: Math.min(sy, ty) - lift + 8 };
    }
    const sx = a.x + BW, sy = a.y + BH / 2, tx = b.x, ty = b.y + BH / 2, c = Math.max(30, (tx - sx) / 2);
    return { d: `M${sx} ${sy} C${sx + c} ${sy} ${tx - c} ${ty} ${tx} ${ty}`, mx: (sx + tx) / 2, my: (sy + ty) / 2 - 6 };
  }

  // Precompute a play as ticks: each tick moves tokens along a set of edges, then lights the nodes they reach.
  function simulate(flow, start, failMode) {
    const out = id => flow.edges.filter(e => e.from === id);
    const gateAlt = e => { const n = flow.nodes.find(x => x.id === e.from); if (!n || n.kind !== 'gate') return false; const on = flow.edges.filter(x => x.from === e.from && x.kind !== 'loop' && x.kind !== 'fail'); return on.indexOf(e) > 0; };
    const fwdIn = id => flow.edges.filter(e => e.to === id && e.kind !== 'loop' && e.kind !== 'fail' && !gateAlt(e)).length;
    const visits = {}, arrivals = {}, ticks = [];
    let active = [start.id], failUsed = false, guard = 0;
    visits[start.id] = 1;
    while (active.length && guard++ < 40) {
      const edges = [];
      active.forEach(id => {
        const es = out(id);
        const fail = es.find(e => e.kind === 'fail');
        if (failMode && fail && !failUsed) { failUsed = true; edges.push(fail); return; }
        const loop = es.find(e => e.kind === 'loop' && (visits[id] || 0) <= (e.times || 1));
        if (loop) { edges.push(loop); return; }
        const onward = es.filter(e => e.kind !== 'loop' && e.kind !== 'fail');
        // A check takes one exit: the first is the happy path, any others are alternatives.
        const node = flow.nodes.find(n => n.id === id);
        edges.push(...(node && node.kind === 'gate' ? onward.slice(0, 1) : onward));
      });
      if (!edges.length) break;
      const next = [];
      edges.forEach(e => {
        if (e.kind === 'loop' || e.kind === 'fail') { next.push(e.to); return; }
        arrivals[e.to] = (arrivals[e.to] || 0) + 1;
        if (arrivals[e.to] >= fwdIn(e.to)) { next.push(e.to); arrivals[e.to] = 0; }
      });
      const uniq = [...new Set(next)];
      uniq.forEach(id => (visits[id] = (visits[id] || 0) + 1));
      ticks.push({ edges, nodes: uniq });
      active = uniq;
    }
    return ticks;
  }

  function render(container, flow, opts = {}) {
    const L = layout(flow);
    const wrap = h('div', { class: 'fx' });
    const bar = h('div', { class: 'fx-bar' });
    const play = h('button', { type: 'button', class: 'fx-btn fx-primary' }, 'Play');
    const step = h('button', { type: 'button', class: 'fx-btn' }, 'Step');
    const hasFail = flow.edges.some(e => e.kind === 'fail');
    const failBtn = hasFail ? h('button', { type: 'button', class: 'fx-btn' }, 'Play a failure') : null;
    const reset = h('button', { type: 'button', class: 'fx-btn' }, 'Reset');
    const status = h('span', { class: 'fx-status', role: 'status' }, opts.status || 'Simulated from the spec');
    bar.append(play, step, failBtn || '', reset, status);

    const scroller = h('div', { class: 'fx-scroll' });
    // Scales down to fit the column (never below 60%); wider flows then scroll.
    const svg = s('svg', { class: 'fx-svg', viewBox: `0 0 ${L.width} ${L.height}`, width: '100%', style: `max-width:${L.width}px;min-width:${Math.round(L.width * 0.6)}px`, role: 'group', 'aria-label': 'Flow diagram. Use Tab to move between steps.' });
    s('defs', {}, svg).innerHTML = '<marker id="fx-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="currentColor"/></marker>';
    const gEdges = s('g', {}, svg), gNodes = s('g', {}, svg), gTokens = s('g', {}, svg);
    const edgeEls = new Map(), nodeEls = new Map();
    const readout = h('div', { class: 'fx-readout', 'aria-live': 'polite' }, h('p', { class: 'fx-hint' }, 'Hover or focus a step or an arrow to see what it does. Play runs the flow from the prompt to completion.'));
    const log = h('ol', { class: 'fx-log' });

    const show = (title, kindText, body, extra) => {
      readout.replaceChildren(h('p', { class: 'fx-r-kind' }, kindText), h('p', { class: 'fx-r-title' }, title), body ? h('p', {}, body) : '', extra || '');
    };
    flow.edges.forEach(e => {
      const p = edgePath(e, L.pos);
      const g = s('g', { class: `fx-edge fx-${e.kind || 'next'}`, tabindex: 0, role: 'img', 'aria-label': `${L.byId[e.from].label} to ${L.byId[e.to].label}${e.label ? ': ' + e.label : ''}` }, gEdges);
      s('path', { class: 'fx-hit', d: p.d }, g);
      const path = s('path', { class: 'fx-line', d: p.d, 'marker-end': 'url(#fx-arrow)' }, g);
      if (e.label) { const t = s('text', { class: 'fx-elabel', x: p.mx, y: p.my, 'text-anchor': 'middle' }, g); t.textContent = e.label; }
      const describe = () => {
        g.classList.add('hover');
        const what = e.kind === 'loop' ? `Goes back for another pass${e.times ? `, up to ${e.times} more` : ''}.` : e.kind === 'fork' ? 'Runs in parallel with its sibling branches.' : e.kind === 'fail' ? 'Taken only when the check fails.' : 'Runs next.';
        show(`${L.byId[e.from].label} → ${L.byId[e.to].label}`, e.kind === 'loop' ? 'Loop' : e.kind === 'fork' ? 'Fork' : e.kind === 'fail' ? 'Failure path' : 'Next', e.label ? `${e.label}. ${what}` : what);
      };
      g.addEventListener('mouseenter', describe); g.addEventListener('focus', describe);
      g.addEventListener('mouseleave', () => g.classList.remove('hover')); g.addEventListener('blur', () => g.classList.remove('hover'));
      edgeEls.set(e, { g, path });
    });
    flow.nodes.forEach(n => {
      const p = L.pos[n.id];
      const g = s('g', { class: `fx-node fx-k-${n.kind}`, transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'img', 'aria-label': `${KIND[n.kind] || n.kind}: ${n.label}. ${n.detail || ''}` }, gNodes);
      shape(g, n);
      const describe = () => {
        nodeEls.forEach(x => x.classList.remove('hover')); g.classList.add('hover');
        flow.edges.forEach(e => edgeEls.get(e).g.classList.toggle('near', e.from === n.id || e.to === n.id));
        const dec = n.decision && opts.decisionLink ? h('p', { class: 'fx-r-dec' }, 'Implements ', opts.decisionLink(n.decision)) : '';
        show(n.label, KIND[n.kind] || n.kind, n.detail, dec);
      };
      g.addEventListener('mouseenter', describe); g.addEventListener('focus', describe);
      g.addEventListener('mouseleave', () => { g.classList.remove('hover'); edgeEls.forEach(x => x.g.classList.remove('near')); });
      g.addEventListener('blur', () => { g.classList.remove('hover'); edgeEls.forEach(x => x.g.classList.remove('near')); });
      nodeEls.set(n.id, g);
    });

    // Playback
    let ticks = [], at = 0, timer = null, mode = false;
    const clear = () => {
      clearTimeout(timer); timer = null; at = 0; gTokens.replaceChildren(); log.replaceChildren();
      nodeEls.forEach(g => g.classList.remove('lit', 'now')); edgeEls.forEach(x => x.g.classList.remove('lit'));
      play.textContent = 'Play';
    };
    const light = id => {
      nodeEls.forEach(g => g.classList.remove('now'));
      const g = nodeEls.get(id); g.classList.add('lit', 'now');
      const n = L.byId[id];
      log.append(h('li', { class: `fx-k-${n.kind}` }, h('b', {}, `${KIND[n.kind] || n.kind}. `), n.label));
    };
    const animate = (path, done) => {
      if (reduce) return done();
      const len = path.getTotalLength(); const tok = s('circle', { class: 'fx-token', r: 6 }, gTokens);
      const t0 = performance.now(), dur = 520;
      const f = now => {
        const k = Math.min(1, (now - t0) / dur); const pt = path.getPointAtLength(len * k);
        tok.setAttribute('cx', pt.x); tok.setAttribute('cy', pt.y);
        if (k < 1) requestAnimationFrame(f); else { tok.remove(); done(); }
      };
      requestAnimationFrame(f);
    };
    const advance = cb => {
      if (at >= ticks.length) { finish(); return; }
      const tk = ticks[at++]; let left = tk.edges.length;
      tk.edges.forEach(e => { const x = edgeEls.get(e); x.g.classList.add('lit'); animate(x.path, () => { if (--left === 0) { tk.nodes.forEach(light); cb && cb(); } }); });
    };
    const finish = () => {
      clearTimeout(timer); timer = null; play.textContent = 'Play again';
      const last = [...log.children].pop();
      status.textContent = mode ? 'Failure path played' : 'Played to completion';
      if (last) last.classList.add('fx-end');
    };
    const begin = failMode => {
      clear(); mode = failMode; ticks = simulate(flow, L.start, failMode);
      status.textContent = failMode ? 'Playing a failure' : 'Playing';
      light(L.start.id);
    };
    const run = () => { advance(() => { timer = setTimeout(run, reduce ? 500 : 180); }); };
    play.addEventListener('click', () => { begin(false); play.textContent = 'Playing'; timer = setTimeout(run, 300); });
    if (failBtn) failBtn.addEventListener('click', () => { begin(true); timer = setTimeout(run, 300); });
    step.addEventListener('click', () => { if (!ticks.length || at >= ticks.length) begin(false); else advance(); });
    reset.addEventListener('click', () => { clear(); status.textContent = opts.status || 'Simulated from the spec'; });

    scroller.append(svg);
    const side = h('div', { class: 'fx-side' }, readout, h('p', { class: 'fx-log-head' }, 'Run'), log);
    wrap.append(bar, h('div', { class: 'fx-body' }, scroller, side));
    container.append(wrap);
    return wrap;
  }

  // Shape checks shared with the build: returns a list of problems.
  function check(flow) {
    const errs = [];
    if (!flow || !Array.isArray(flow.nodes) || !Array.isArray(flow.edges)) return ['flow needs nodes and edges'];
    const ids = new Set(flow.nodes.map(n => n.id));
    if (ids.size !== flow.nodes.length) errs.push('duplicate node ids');
    const kinds = Object.keys(KIND);
    flow.nodes.forEach(n => { if (!kinds.includes(n.kind)) errs.push(`node ${n.id} has unknown kind ${n.kind}`); if (!n.label) errs.push(`node ${n.id} needs a label`); if (!n.detail) errs.push(`node ${n.id} needs a detail`); });
    if (flow.nodes.filter(n => n.kind === 'prompt').length !== 1) errs.push('exactly one prompt node');
    if (!flow.nodes.some(n => n.kind === 'complete')) errs.push('at least one complete node');
    flow.edges.forEach(e => {
      if (!ids.has(e.from) || !ids.has(e.to)) errs.push(`edge ${e.from}->${e.to} points at a missing node`);
      if (e.kind && !['next', 'fork', 'loop', 'fail'].includes(e.kind)) errs.push(`edge ${e.from}->${e.to} has unknown kind ${e.kind}`);
    });
    const start = flow.nodes.find(n => n.kind === 'prompt');
    if (start) {
      const seen = new Set([start.id]), q = [start.id];
      while (q.length) { const id = q.shift(); flow.edges.filter(e => e.from === id).forEach(e => { if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); } }); }
      flow.nodes.forEach(n => { if (!seen.has(n.id)) errs.push(`node ${n.id} is not reachable from the prompt`); });
      try { const t = simulate(flow, start, false); const end = t.length ? t[t.length - 1].nodes : []; if (!end.some(id => flow.nodes.find(n => n.id === id)?.kind === 'complete')) errs.push('playing the flow does not reach a complete node'); } catch (x) { errs.push('flow does not play: ' + x.message); }
    }
    const fwd = flow.edges.filter(e => e.kind !== 'loop');
    const indeg = Object.fromEntries(flow.nodes.map(n => [n.id, 0])); fwd.forEach(e => indeg[e.to]++);
    const q = flow.nodes.filter(n => !indeg[n.id]).map(n => n.id); let c = 0;
    while (q.length) { const id = q.shift(); c++; fwd.filter(e => e.from === id).forEach(e => { if (--indeg[e.to] === 0) q.push(e.to); }); }
    if (c !== flow.nodes.length) errs.push('a cycle that is not marked as a loop edge');
    return errs;
  }

  const api = { render, check, simulate };
  if (typeof window !== 'undefined') window.WBFlow = api;
  if (typeof module !== 'undefined') module.exports = api;
  if (typeof globalThis !== 'undefined') globalThis.WBFlow = api;
})();
