// Renders one video page from window.WORKBOOK. The video number is on <body data-video>.
// Frames are read from the mirror cache; nothing is copied into this repo.
(() => {
  window.WBX.ready.then(render);

  function render() {
    const { decisionControl, consequences, watchedPct, WB, pad, D, V, C, phaseOf, AGENT_STEPS, OUR_STEPS, implsFor, el, MARK, verdict, note, stepDots } = window.WBX;
    const n = Number(document.body.dataset.video);
    const c = C[n], v = V(n), ph = phaseOf(n);
    const MIRROR = '../../../disler/media/youtube/cache/';
    const page = m => `${pad(m)}.html`;
    const secs = t => String(t).split(':').reduce((a, x) => a * 60 + Number(x), 0);
    let watcher = null;
    const at = t => { const a = el('a', { href: `${c.url}&t=${secs(t)}s`, target: '_blank', rel: 'noopener', 'aria-label': `Play the video at ${t}` }, t); a.addEventListener('click', e => { if (watcher && watcher.seek(secs(t))) e.preventDefault(); }); return a; };
    const dlink = id => el('a', { href: `../core.html#${id}` }, id);
    const sheet = document.getElementById('sheet');
    document.title = `Video ${n}: ${v?.name || c.title}`;

    const pager = el('nav', { class: 'pager', 'aria-label': 'Workbook pages' },
      n > 1 ? el('a', { href: page(n - 1) }, `Video ${n - 1}`) : el('span', { class: 'here' }, 'First video'),
      el('a', { href: '../core.html' }, 'The core'),
      n < 50 ? el('a', { href: page(n + 1) }, `Video ${n + 1}`) : el('span', { class: 'here' }, 'Last video'));
    sheet.append(pager);

    const tb = el('dl', { class: 'title-block' });
    [['Sheet', `Video ${n}`], ['Phase', ph.name], ['Published', c.published], ['Watched by Tyler', v?.watchedByTyler || (watchedPct(n) ? `${watchedPct(n)}% here` : 'Not yet')], ['Read by agent', v?.readByAgent || 'Not yet']]
      .forEach(([k, val]) => tb.append(el('div', {}, el('dt', {}, k), el('dd', {}, val))));
    sheet.append(tb);

    sheet.append(el('header', { class: 'intro' },
      el('h1', { class: 'video-name' }, v?.name || `Video ${n}`),
      el('p', { class: 'source-title' }, el('a', { href: c.url, target: '_blank', rel: 'noopener' }, c.title), `, ${c.length}`),
      v ? el('div', { class: 'concept' }, (v.concept || []).map(p => el('p', {}, p))) : el('p', { class: 'lede' }, 'Not read yet. No decisions or implementation for this video so far.'),
      v && !v.watchedByTyler && v.readByAgent ? el('p', { class: 'lede provenance' }, 'An agent read this video from its transcript and frames. Every decision on this page is a proposal until Tyler watches it and confirms it.') : null));

    // Watch inline
    sheet.append(note('Watch', 'Plays here and tracks how much you have watched, in this browser.'));
    const watchSec = el('section', { class: 'block', 'aria-labelledby': 'h-watch' }, el('h2', { id: 'h-watch' }, 'Watch'));
    sheet.append(watchSec);
    const watchDd = tb.querySelectorAll('dd')[3];
    if (window.WBWatch) watcher = window.WBWatch.mount(watchSec, { id: c.id, duration: c.duration_s, onProgress: p => { if (!v?.watchedByTyler && watchDd) watchDd.textContent = p ? `${p}% here` : 'Not yet'; } });

    // Progress for this video
    const steps = (list, who) => el('ol', { class: 'vsteps ' + who }, list.map(st => el('li', { class: st.test(v, n) ? 'on' : null }, st.name)));
    sheet.append(note('Progress', 'The first three are agent prep. The last four are Tyler and the system.'));
    sheet.append(el('section', { class: 'block', 'aria-label': 'Progress for this video' }, stepDots(v, n), steps(AGENT_STEPS, 'agent'), steps(OUR_STEPS, 'ours')));
    if (!v) { sheet.append(pager.cloneNode(true)); return; }

    // Decisions
    const intro = (v.decisions?.introduces || []).map(id => D[id]);
    const touch = (v.decisions?.touches || []).map(id => D[id]);
    sheet.append(note('Decisions', `${intro.length} decided here, ${touch.length} revisited. A decision is made once, in the first video that raises it.`));
    const sec = el('section', { class: 'block', 'aria-labelledby': 'h-dec' }, el('h2', { id: 'h-dec' }, 'Decisions to make'));
    const card = d => {
      const markSpan = el('span', { class: 'dcard-mark' }, verdict(d.mark), d.decidedBy === 'agent' ? el('span', { class: 'feeds' }, 'Proposed by an agent') : el('span', { class: 'feeds' }, 'Your choice'));
      const cons = consequences(d);
      return el('article', { class: 'dcard', id: d.id },
        el('header', { class: 'dcard-head' }, el('a', { class: 'did', href: `../core.html#${d.id}` }, d.id), el('h3', {}, d.question), markSpan),
        el('p', { class: 'dcard-what' }, d.what || d.why),
        el('dl', { class: 'dcard-facts' },
          el('div', {}, el('dt', {}, 'Agent proposed'), el('dd', {}, `${MARK[d.proposal?.mark || d.mark]}. ${d.proposal?.answer || d.answer}`)),
          el('div', {}, el('dt', {}, 'Why'), el('dd', {}, d.why)),
          d.slot ? el('div', {}, el('dt', {}, 'Either-or choice'), el('dd', {}, `${d.slot}: only one decision in this choice can be Will use.`)) : null,
          (d.merged || []).length ? el('div', {}, el('dt', {}, 'Includes'), el('dd', {}, el('ul', { class: 'dcard-incl' }, d.merged.map(m => el('li', {}, el('b', {}, m.short + '. '), m.answer || m.question, el('span', { class: 'feeds' }, `Was ${m.id}, raised in video ${m.introducedIn}`)))))) : null,
          cons.map(([k, val]) => el('div', {}, el('dt', {}, k), el('dd', {}, val)))),
        decisionControl(d, dd => { markSpan.replaceChildren(verdict(dd.mark), el('span', { class: 'feeds' }, dd.decidedBy === 'agent' ? 'Proposed by an agent' : 'Your choice')); }));
    };
    if (intro.length) sec.append(el('div', { class: 'dcards' }, intro.map(card)));
    if (!intro.length) sec.append(el('p', {}, 'Nothing new is decided here. Everything this video raises was decided earlier.'));
    if (touch.length) {
      sec.append(el('h3', { class: 'sub' }, 'Revisited from earlier videos'));
      sec.append(el('ul', { class: 'code-refs' }, touch.map(d => {
        const t = d.touchedBy.find(t => t.n === n);
        return el('li', {}, dlink(d.id), ` ${d.short} `, el('span', { class: 'feeds' }, d.introducedIn ? `from video ${d.introducedIn}` : 'decided before watching'),
          el('p', { class: t.challenge ? 'fail' : null }, (t.challenge ? 'Challenge: ' : '') + t.note));
      })));
    }
    sheet.append(sec);

    // Implementation
    const im = v.implementation;
    sheet.append(note('Minimum implementation', 'The smallest thing the system must do before this video counts as implemented.'));
    sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-impl' },
      el('h2', { id: 'h-impl' }, `${im.id} ${im.title}`),
      el('p', { class: 'concept' }, im.what),
      el('div', { class: 'proof' + (im.status === 'specified' ? ' unbuilt' : '') },
        el('h4', {}, im.status === 'specified' ? 'Counts as implemented when' : im.status === 'built' ? 'Built. Try it' : 'Tried'),
        el('p', {}, im.doneWhen),
        im.check ? el('div', { class: 'cmd' }, el('code', {}, im.check)) : null),
      el('dl', { class: 'facts', style: 'margin-top:14px' },
        el('div', {}, el('dt', {}, 'Builds on'), el('dd', {}, (im.dependsOn || []).length ? im.dependsOn.map((id, i) => [i ? ', ' : '', el('a', { href: page(Number(id.slice(2))) }, id)]) : 'Nothing. This is the start.')),
        el('div', {}, el('dt', {}, 'Implements'), el('dd', {}, im.implements.map((id, i) => [i ? ', ' : '', dlink(id)]))),
        el('div', {}, el('dt', {}, 'Status'), el('dd', {}, im.status[0].toUpperCase() + im.status.slice(1))))));

    sheet.append(note('Demo', im.status === 'specified' ? 'Simulated from the spec. Once built, this plays a recorded run.' : 'Plays a recorded run of the implementation.'));
    const demo = el('section', { class: 'block', 'aria-labelledby': 'h-demo' }, el('h2', { id: 'h-demo' }, 'Demo'));
    if (im.flow && window.WBFlow) {
      window.WBFlow.render(demo, im.flow, { status: im.status === 'specified' ? 'Simulated from the spec' : 'Recorded run', decisionLink: dlink });
    } else {
      demo.append(el('div', { class: 'try-empty' }, el('p', {}, 'No demo flow yet for this implementation.')));
    }
    demo.append(el('p', { class: 'prow-help', style: 'margin-top:12px' }, im.status === 'specified' ? `Nothing to try for real yet. ${im.id} is specified, not built. ` : '', 'Track progress on ', el('a', { href: '../core.html' }, 'the core'), '.'));
    sheet.append(demo);

    // Frames
    sheet.append(note('Frames', 'From the mirror cache. Each time opens the video there.'));
    const frames = el('div', { class: 'frames' });
    (v.frames || []).forEach(f => {
      const img = el('img', { src: MIRROR + c.id + '/' + f.file, alt: f.alt, width: 320, height: 180, loading: 'lazy' });
      img.addEventListener('error', () => img.replaceWith(el('div', { class: 'try-empty' }, el('p', {}, 'Frame not in the mirror cache. From the mirror root, run:'), el('code', {}, `bun media/youtube.js --frames ${c.id}`))), { once: true });
      frames.append(el('figure', {}, img, el('figcaption', {}, at(f.t), f.caption)));
    });
    sheet.append(el('section', { class: 'block', 'aria-label': 'Frames' }, frames));

    // Code
    sheet.append(note('Where it lives', (v.code || []).length ? 'Read-only, in the mirror.' : 'No checkout for this video.'));
    sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-code' },
      el('h2', { id: 'h-code' }, 'In the code'),
      (v.code || []).length
        ? el('ul', { class: 'code-refs' }, v.code.map(x => el('li', {}, el('code', {}, x.path), el('p', {}, x.note))))
        : el('p', { style: 'max-width:40em' }, v.noCode || 'Nothing to read in the mirror for this one.')));

    // Transcript index
    sheet.append(note('Index', `${v.items.length} items. Each mark is a registry decision.`));
    sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-items' },
      el('h2', { id: 'h-items' }, 'From the transcript'),
      el('table', { class: 'index' },
        el('thead', {}, el('tr', {}, ['Item', 'At', 'Decision', 'Why'].map(h => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, v.items.map(it => {
          const d = it.decision ? D[it.decision] : null;
          return el('tr', {},
            el('td', { class: 'item' }, it.item),
            el('td', { class: 'at' }, at(it.at)),
            el('td', {}, d ? [verdict(it.mark || d.mark), el('span', { class: 'feeds' }, dlink(d.id))] : el('span', { class: 'feeds' }, 'Context only')),
            el('td', { class: 'why' }, it.why));
        })))));

    if ((v.repos || []).length) {
      sheet.append(note('Repos', 'Named in the description or shown on screen.'));
      sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-repos' },
        el('h2', { id: 'h-repos' }, 'Repos'),
        el('table', { class: 'index' },
          el('thead', {}, el('tr', {}, ['Repo', 'Mark', 'Why'].map(h => el('th', { scope: 'col' }, h)))),
          el('tbody', {}, v.repos.map(r => el('tr', {},
            el('td', { class: 'item' }, el('a', { href: r.href, target: '_blank', rel: 'noopener' }, r.name), el('span', { class: 'feeds' }, r.local ? 'Cloned in the mirror' : 'Not cloned')),
            el('td', {}, r.mark ? verdict(r.mark) : '—'),
            el('td', { class: 'why' }, r.why)))))));
    }

    sheet.append(pager.cloneNode(true));
  }
})();
