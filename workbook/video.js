// Renders one video page from its <script type="application/json" id="video-data"> block.
// Frames are read from the mirror cache; nothing is copied into this repo.
(() => {
  const d = JSON.parse(document.getElementById('video-data').textContent);
  const MIRROR = '../../../disler/media/youtube/cache/';
  const MARK = { use: 'Will use', refuse: 'Will not use', open: 'Not decided' };
  const GLYPH = {
    use: '<circle cx="11" cy="11" r="7" fill="var(--blue)"/>',
    refuse: '<path d="M5 5l12 12M17 5L5 17" stroke="var(--red)" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
    open: '<circle cx="11" cy="11" r="7" fill="none" stroke="var(--ink)" stroke-width="1.5"/><path d="M11 4a7 7 0 0 1 0 14z" fill="var(--ink-soft)"/>'
  };
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null) continue;
      if (k === 'class') n.className = v; else n.setAttribute(k, v);
    }
    for (const k of kids.flat()) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  };
  const secs = t => t.split(':').reduce((a, x) => a * 60 + Number(x), 0);
  const at = t => el('a', { href: `${d.url}&t=${secs(t)}s`, target: '_blank', rel: 'noopener', 'aria-label': `Open the video at ${t}` }, t);
  const verdict = m => {
    const s = el('span', { class: 'verdict ' + m });
    s.innerHTML = `<svg class="mark" viewBox="0 0 22 22" width="18" height="18" aria-hidden="true">${GLYPH[m]}</svg>`;
    s.append(MARK[m]);
    return s;
  };
  const note = (title, text) => el('p', { class: 'margin-note' }, el('strong', {}, title), text);

  document.title = `Video ${d.n}: ${d.name}`;
  const sheet = document.getElementById('sheet');

  const pager = el('nav', { class: 'pager', 'aria-label': 'Workbook pages' },
    d.prev ? el('a', { href: d.prev.href }, `Video ${d.prev.n}`) : el('span', { class: 'here' }, 'First video'),
    el('a', { href: '../core.html' }, 'The core'),
    d.next ? (d.next.href ? el('a', { href: d.next.href }, `Video ${d.next.n}`) : el('span', { class: 'here' }, `Video ${d.next.n} has no page yet`)) : el('span', { class: 'here' }, 'Last video'));
  sheet.append(pager);

  const tb = el('dl', { class: 'title-block' });
  [['Sheet', `Video ${d.n}`], ['Section', d.section], ['Published', d.published], ['Watched by Tyler', d.watchedByTyler || 'Not yet'], ['Read by agent', d.readByAgent || 'No']]
    .forEach(([k, v]) => tb.append(el('div', {}, el('dt', {}, k), el('dd', {}, v))));
  sheet.append(tb);

  sheet.append(el('header', { class: 'intro' },
    el('h1', { class: 'video-name' }, d.name),
    el('p', { class: 'source-title' }, el('a', { href: d.url, target: '_blank', rel: 'noopener' }, d.title), `, ${d.length}`),
    el('div', { class: 'concept' }, d.concept.map(p => el('p', {}, p))),
    !d.watchedByTyler && d.readByAgent
      ? el('p', { class: 'lede provenance' }, 'An agent read this video from its transcript and frames. Every mark on this page is a proposal until Tyler watches it and confirms it.')
      : null));

  // Frames
  sheet.append(note('Frames', 'From the mirror cache. Each time opens the video there.'));
  const frames = el('div', { class: 'frames' });
  d.frames.forEach(f => {
    const img = el('img', { src: MIRROR + d.id + '/' + f.file, alt: f.alt, width: 320, height: 180, loading: 'lazy' });
    const cap = el('figcaption', {}, at(f.t), f.caption);
    img.addEventListener('error', () => {
      img.replaceWith(el('div', { class: 'try-empty' }, el('p', {}, 'Frame not in the mirror cache. From the mirror root, run:'), el('code', {}, `bun media/youtube.js --frames ${d.id}`)));
    }, { once: true });
    frames.append(el('figure', {}, img, cap));
  });
  sheet.append(el('section', { class: 'block', 'aria-label': 'Frames' }, frames));

  // Code
  sheet.append(note('Where it lives', d.code.length ? 'Read-only, in the mirror.' : 'No checkout for this video.'));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-code' },
    el('h2', { id: 'h-code' }, 'In the code'),
    d.code.length
      ? el('ul', { class: 'code-refs' }, d.code.map(c => el('li', {}, el('code', {}, c.path), el('p', {}, c.note))))
      : el('p', { style: 'max-width:40em' }, d.noCode || 'Nothing to read in the mirror for this one.')));

  // Index: transcript items and repos
  const indexTable = (rows, cols) => {
    const t = el('table', { class: 'index' });
    t.append(el('thead', {}, el('tr', {}, cols.map(c => el('th', { scope: 'col' }, c)))));
    t.append(el('tbody', {}, rows));
    return t;
  };
  sheet.append(note('Index', `${d.items.length} items. A mark here is for the harness, not a judgment of the idea.`));
  const itemRows = d.items.map(i => el('tr', {},
    el('td', { class: 'item' }, i.item, i.feeds ? el('a', { class: 'feeds', href: `../core.html#${i.feeds}` }, 'In the core') : null),
    el('td', { class: 'at' }, at(i.at)),
    el('td', {}, verdict(i.mark)),
    el('td', { class: 'why' }, i.why)));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-items' },
    el('h2', { id: 'h-items' }, 'From the transcript'),
    indexTable(itemRows, ['Item', 'At', 'Mark', 'Why'])));

  if (d.repos.length) {
    sheet.append(note('Repos', 'Named in the description or shown on screen.'));
    const repoRows = d.repos.map(r => el('tr', {},
      el('td', { class: 'item' }, el('a', { href: r.href, target: '_blank', rel: 'noopener' }, r.name), r.local ? el('span', { class: 'feeds' }, 'Cloned in the mirror') : el('span', { class: 'feeds' }, 'Not cloned')),
      el('td', {}, verdict(r.mark)),
      el('td', { class: 'why' }, r.why)));
    sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-repos' },
      el('h2', { id: 'h-repos' }, 'Repos'),
      indexTable(repoRows, ['Repo', 'Mark', 'Why'])));
  }

  // Try it
  sheet.append(note('Try it', 'Opens once the harness has built something from this video.'));
  sheet.append(el('section', { class: 'block', 'aria-labelledby': 'h-try' },
    el('h2', { id: 'h-try' }, 'Try it'),
    el('div', { class: 'try-empty' },
      el('p', {}, d.try || 'Nothing to try yet. The harness has not built anything from this video.'),
      el('p', {}, 'Track progress on ', el('a', { href: '../core.html' }, 'the core'), '.'))));

  sheet.append(pager.cloneNode(true));
})();
