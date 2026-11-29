// Shared helpers and progress math for the workbook pages. Data comes from data.js (window.WORKBOOK).
(() => {
  const WB = window.WORKBOOK;
  const pad = n => String(n).padStart(2, '0');
  const D = Object.fromEntries(WB.decisions.map(d => [d.id, d]));
  const V = n => WB.videos[n] || null;
  const C = Object.fromEntries(WB.curriculum.videos.map(v => [v.n, v]));
  const watchedPct = n => (window.WBWatch && C[n]) ? window.WBWatch.pct(C[n].id, C[n].duration_s) : 0;
  const phaseOf = n => WB.curriculum.phases.find(p => n >= p.videos[0] && n <= p.videos[1]);

  // Steps per video. The agent can do the first three; the last four are Tyler's and the system's.
  const AGENT_STEPS = [
    { key: 'read', name: 'Read', test: v => !!v?.readByAgent },
    { key: 'decisions', name: 'Decisions proposed', test: v => !!v && ((v.decisions?.introduces || []).length + (v.decisions?.touches || []).length) > 0 },
    { key: 'spec', name: 'Implementation specified', test: v => !!v?.implementation }
  ];
  const OUR_STEPS = [
    { key: 'watched', name: 'Watched by Tyler', test: (v, n) => !!v?.watchedByTyler || watchedPct(n) >= 90 },
    { key: 'confirmed', name: 'Decisions confirmed', test: v => !!v?.confirmedByTyler || (!!v && (v.decisions?.introduces || []).length > 0 && v.decisions.introduces.every(id => D[id]?.decidedBy === 'tyler')) },
    { key: 'built', name: 'Built', test: v => ['built', 'tried'].includes(v?.implementation?.status) },
    { key: 'tried', name: 'Tried by Tyler', test: v => v?.implementation?.status === 'tried' }
  ];
  const progress = (ns = WB.curriculum.videos.map(v => v.n)) => {
    const count = steps => ns.reduce((a, n) => a + steps.filter(s => s.test(V(n), n)).length, 0);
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
    open: '<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M11 4a7 7 0 0 1 0 14z" fill="var(--ink-soft)"/>',
    other: '<rect x="4.5" y="4.5" width="13" height="13" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M8 11h6M11 8v6" stroke="var(--ink)" stroke-width="1.5"/>'
  };
  const MARK = { use: 'Will use and implement', refuse: 'Do not use', open: 'Not sure yet', other: 'Other' };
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
  const stepDots = (v, n) => el('span', { class: 'steps' },
    AGENT_STEPS.map(s => el('i', { class: 'agent' + (s.test(v, n) ? ' on' : ''), title: s.name })),
    el('i', { class: 'gap', 'aria-hidden': 'true' }),
    OUR_STEPS.map(s => el('i', { class: 'ours' + (s.test(v, n) ? ' on' : ''), title: s.name })));
  const copyButton = (text, code) => {
    const btn = el('button', { class: 'copy', type: 'button' }, 'Copy');
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
      catch { const r = document.createRange(); r.selectNodeContents(code); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = 'Selected'; }
      setTimeout(() => (btn.textContent = 'Copy'), 1600);
    });
    return btn;
  };

  // ---------- Tyler's choices ----------
  // The local server saves choices into workbook/data/choices.json. Opened from disk, they fall back to
  // the committed copy in data.js plus this browser's localStorage.
  const API = (() => { const i = location.pathname.indexOf('/workbook/'); return location.protocol.startsWith('http') && i >= 0 ? location.pathname.slice(0, i) + '/workbook/api/choices' : null; })();
  const LS = 'wb.choices';
  let serverOk = false;
  const localChoices = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
  const applyChoice = (d, c) => {
    if (!d.proposal) d.proposal = { mark: d.mark, answer: d.answer, decidedBy: d.decidedBy };
    if (c) { d.mark = c.choice; d.decidedBy = 'tyler'; d.tyler = c; }
    else { d.mark = d.proposal.mark; d.decidedBy = d.proposal.decidedBy; d.tyler = null; }
  };
  const ready = (async () => {
    let choices = { ...((WB.choices && WB.choices.choices) || {}) };
    if (API) {
      try { const r = await fetch(API, { cache: 'no-store' }); if (r.ok) { choices = (await r.json()).choices || {}; serverOk = true; } } catch { /* fall back */ }
    }
    if (!serverOk) Object.assign(choices, localChoices());
    WB.decisions.forEach(d => { if (d.decidedBy === 'tyler' && !choices[d.id]) return; applyChoice(d, choices[d.id] || null); });
  })();
  const saveChoice = async (id, choice, note) => {
    const d = D[id];
    if (API && serverOk) {
      const r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, choice, note }) });
      const body = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(body.error || `Save failed (${r.status}).`);
      applyChoice(d, body.saved);
      return 'Saved to workbook/data/choices.json.';
    }
    const all = localChoices();
    if (choice === null) delete all[id]; else all[id] = { choice, note, at: new Date().toISOString() };
    try { localStorage.setItem(LS, JSON.stringify(all)); } catch { throw new Error('This browser blocked saving. Open the workbook at workbook.localhost.'); }
    applyChoice(d, all[id] || null);
    return 'Saved in this browser only. Open workbook.localhost to save it to the repo.';
  };
  const consequences = d => {
    const out = [];
    if (d.ifUse) out.push(['If you use it', d.ifUse]);
    if (d.ifNot) out.push(['If you do not', d.ifNot]);
    const by = implsFor(d.id);
    if (by.length) out.push(['Built by', by.map(i => `${i.id} ${i.title}`).join('; ') + '. Choosing Do not use or Not sure yet means these implementations must change.']);
    const kids = WB.decisions.filter(x => x.parent === d.id);
    const settles = kids.filter(k => k.relation === 'settles'), moots = kids.filter(k => k.relation === 'moots'), refines = kids.filter(k => k.relation === 'refines');
    if (settles.length) out.push(['Settles', settles.map(k => `${k.id} ${k.short}`).join('; ')]);
    if (moots.length) out.push(['Removes, if you say no', moots.map(k => `${k.id} ${k.short}`).join('; ')]);
    if (refines.length) out.push(['Details under it', refines.map(k => `${k.id} ${k.short}`).join('; ')]);
    if (d.parent && D[d.parent]) out.push(['Depends on', `${d.parent} ${D[d.parent].short} (${d.relation})`]);
    return out;
  };
  // The four-way control. onChange(d) lets the page repaint marks.
  const OPTIONS = [['use', 'Will use and implement'], ['refuse', 'Do not use'], ['open', 'Not sure yet'], ['other', 'Other']];
  let ctl = 0;
  const decisionControl = (d, onChange) => {
    const name = `dc-${d.id}-${++ctl}`;
    const status = el('span', { class: 'dc-status', role: 'status' }, d.tyler ? `Your choice, saved ${d.tyler.at.slice(0, 10)}.` : `Not chosen yet. The agent proposed: ${MARK[d.proposal?.mark || d.mark]}.`);
    const note = el('textarea', { class: 'dc-note', rows: 2, placeholder: 'Your reasons, or what you chose if Other. Saved with the choice.', 'aria-label': `Note for ${d.id}` });
    note.value = d.tyler?.note || '';
    const group = el('div', { class: 'dc-options', role: 'radiogroup', 'aria-label': `Your choice for ${d.id}` },
      OPTIONS.map(([val, label]) => el('label', { class: 'dc-opt dc-' + val },
        el('input', { type: 'radio', name, value: val, checked: d.tyler?.choice === val ? true : null }), svg(GLYPH[val], null, 16), el('span', {}, label))));
    const clear = el('button', { type: 'button', class: 'dc-clear' }, 'Clear my choice');
    const saveNote = el('button', { type: 'button', class: 'dc-save' }, 'Save note');
    const run = async (choice) => {
      if (choice === 'other' && !note.value.trim()) { status.textContent = 'Other needs a note. Write what you chose, then select Other again or press Save note.'; note.focus(); group.querySelectorAll('input').forEach(i => (i.checked = d.tyler?.choice === i.value)); return; }
      status.textContent = 'Saving';
      try { status.textContent = await saveChoice(d.id, choice, note.value.trim()); box.classList.toggle('chosen', !!d.tyler); onChange && onChange(d); }
      catch (e) { status.textContent = e.message; }
    };
    group.addEventListener('change', e => run(e.target.value));
    saveNote.addEventListener('click', () => { const c = group.querySelector('input:checked'); if (c) run(c.value); else status.textContent = 'Pick a choice first, then save the note.'; });
    clear.addEventListener('click', () => { group.querySelectorAll('input').forEach(i => (i.checked = false)); note.value = ''; run(null); });
    const box = el('div', { class: 'dc' + (d.tyler ? ' chosen' : '') }, group, note, el('div', { class: 'dc-row' }, saveNote, clear, status));
    return box;
  };

  window.WBX = { ready, saveChoice, consequences, decisionControl, OPTIONS, watchedPct, WB, pad, D, V, C, phaseOf, AGENT_STEPS, OUR_STEPS, progress, impls, implsFor, rung, el, GLYPH, MARK, svg, verdict, note, bar, stepDots, copyButton };
})();

// ---------- Per-page chat and live reload (needs the workbook server) ----------
// Chat is saved on this Mac in workbook/data/chat/<page>.jsonl (gitignored: the repo is public).
// For now it is only messages. An agent that links in later reads the file.
(() => {
  const { el, ready } = window.WBX;
  const m = location.pathname.match(/\/videos\/(\d\d)\.html$/);
  const PAGE = m ? 'v' + m[1] : 'core';
  const i = location.pathname.indexOf('/workbook/');
  const base = location.protocol.startsWith('http') && i >= 0 ? location.pathname.slice(0, i) + '/workbook/api/' : null;
  const DRAFT = 'wb.chatdraft.' + PAGE;
  const getDraft = () => { try { return localStorage.getItem(DRAFT) || ''; } catch { return ''; } };
  const setDraft = v => { try { v ? localStorage.setItem(DRAFT, v) : localStorage.removeItem(DRAFT); } catch { /* draft just is not kept */ } };

  ready.then(() => {
    const list = el('ol', { class: 'chat-list', 'aria-live': 'polite' });
    const box = el('textarea', { class: 'chat-box', rows: 3, 'aria-label': `Message for ${PAGE === 'core' ? 'the core' : 'video ' + Number(PAGE.slice(1))}`, placeholder: 'Write a message. An agent that links in to this page will read it.' });
    box.value = getDraft();
    const status = el('span', { class: 'chat-status', role: 'status' });
    const send = el('button', { type: 'button', class: 'fx-btn fx-primary' }, 'Send');
    const toggle = el('button', { type: 'button', class: 'chat-toggle', 'aria-expanded': 'false', 'aria-controls': 'chat-panel' }, 'Chat');
    const count = el('span', { class: 'chat-count' }); toggle.append(count);
    const panel = el('section', { class: 'chat-panel', id: 'chat-panel', 'aria-label': 'Page chat', hidden: true },
      el('header', {}, el('b', {}, PAGE === 'core' ? 'Chat: the core' : `Chat: video ${Number(PAGE.slice(1))}`), el('p', { class: 'prow-help' }, 'Saved on this Mac only. Messages wait here until an agent links in to this page.')),
      list, box, el('div', { class: 'dc-row' }, send, status));
    document.body.append(toggle, panel);

    const paint = msgs => {
      list.replaceChildren(...msgs.map(x => el('li', { class: 'chat-msg ' + x.from }, el('time', { datetime: x.at }, new Date(x.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })), el('p', {}, x.text))));
      count.textContent = msgs.length ? ` ${msgs.length}` : '';
      list.scrollTop = list.scrollHeight;
    };
    const load = async () => {
      if (!base) { status.textContent = 'Messages need the workbook server. Open workbook.localhost.'; send.disabled = true; return; }
      try { paint((await (await fetch(base + 'chat/' + PAGE, { cache: 'no-store' })).json()).messages || []); } catch { status.textContent = 'Could not reach the workbook server.'; }
    };
    const post = async () => {
      const text = box.value.trim(); if (!text) { status.textContent = 'Write a message first.'; return; }
      status.textContent = 'Sending'; send.disabled = true;
      try {
        const r = await fetch(base + 'chat/' + PAGE, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) });
        const body = await r.json(); if (!r.ok) throw new Error(body.error || 'Send failed.');
        box.value = ''; setDraft(''); status.textContent = 'Sent.'; await load();
      } catch (e) { status.textContent = e.message; } finally { send.disabled = !base; }
    };
    toggle.addEventListener('click', () => { const open = panel.hidden; panel.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); if (open) { load(); box.focus(); } });
    send.addEventListener('click', post);
    box.addEventListener('input', () => setDraft(box.value));
    box.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); post(); } });
    panel.addEventListener('keydown', e => { if (e.key === 'Escape') { panel.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); } });
    if (base) fetch(base + 'chat/' + PAGE, { cache: 'no-store' }).then(r => r.json()).then(b => { count.textContent = b.messages?.length ? ` ${b.messages.length}` : ''; }).catch(() => {});

    // Live reload and build errors.
    if (!base) return;
    const banner = el('div', { class: 'build-banner', role: 'alert', hidden: true });
    document.body.prepend(banner);
    const es = new EventSource(base + 'events');
    es.addEventListener('reload', () => { banner.hidden = true; location.reload(); });
    es.addEventListener('error', e => { if (e.data) { const d = JSON.parse(e.data); banner.textContent = `The data does not build: ${d.message}`; banner.hidden = false; } });
  });
})();
