// Inline video playback and watch tracking. Progress lives in this browser's localStorage, per video,
// as 5-second buckets actually played, so skipping ahead does not count as watched.
(() => {
  const BUCKET = 5, DONE = 90, KEY = id => `wb.watch.${id}`;
  const load = id => { try { return JSON.parse(localStorage.getItem(KEY(id))) || null; } catch { return null; } };
  // Merge with what is stored, so another tab or an earlier visit never loses watched time. Reset passes force.
  const save = (id, st, force) => {
    try {
      if (!force) {
        const old = load(id);
        if (old && old.b && old.b.length === st.b.length) st.b = [...st.b].map((c, i) => (c === '1' || old.b[i] === '1') ? '1' : '0').join('');
      }
      localStorage.setItem(KEY(id), JSON.stringify(st));
    } catch { /* private mode: tracking just stops */ }
  };
  const state = (id, duration) => {
    const n = Math.max(1, Math.ceil(duration / BUCKET));
    const st = load(id) || { b: '', last: 0 };
    if (st.b.length !== n) st.b = (st.b + '0'.repeat(n)).slice(0, n);
    return st;
  };
  const pct = (id, duration) => {
    const st = load(id); if (!st || !st.b) return 0;
    const n = Math.max(1, Math.ceil(duration / BUCKET));
    return Math.min(100, Math.round(100 * (st.b.match(/1/g) || []).length / n));
  };
  const resumeAt = id => (load(id) || {}).last || 0;
  const fmt = s => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(x).padStart(2, '0')}`; };

  let apiReady = null;
  const api = () => apiReady ||= new Promise(resolve => {
    if (window.YT && window.YT.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(window.YT); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  });

  // mount(container, { id, duration, onProgress }) -> { seek(seconds) }
  function mount(container, { id, duration, onProgress }) {
    const h = (tag, attrs = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v); kids.flat().forEach(k => k != null && n.append(k.nodeType ? k : document.createTextNode(String(k)))); return n; };
    const st = state(id, duration);
    const frame = h('div', { class: 'wv-frame' }, h('div', { id: `wv-${id}` }));
    const fill = h('div', { class: 'bar-fill' });
    const label = h('span', { class: 'wv-pct' });
    const meta = h('span', { class: 'wv-meta' });
    const reset = h('button', { type: 'button', class: 'fx-btn' }, 'Reset progress');
    const bar = h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': 'Watched' }, fill);
    const strip = h('div', { class: 'wv-strip' });
    const n = st.b.length;
    const cells = Array.from({ length: Math.min(n, 120) }, () => h('i'));
    strip.append(...cells);
    const paint = () => {
      const p = pct(id, duration); fill.style.width = p + '%'; bar.setAttribute('aria-valuenow', p);
      label.textContent = `${p}% watched`;
      meta.textContent = p >= DONE ? 'Counts as watched.' : st.last ? `Resumes at ${fmt(st.last)}.` : 'Not started.';
      const per = n / cells.length;
      cells.forEach((c, i) => { const seg = st.b.slice(Math.floor(i * per), Math.floor((i + 1) * per)) || st.b[Math.floor(i * per)] || '0'; c.className = seg.includes('1') ? (seg.includes('0') ? 'part' : 'on') : ''; });
      onProgress && onProgress(p);
    };
    const panel = h('div', { class: 'wv-panel' }, h('div', { class: 'wv-row' }, label, meta, reset), bar, strip,
      h('p', { class: 'prow-help' }, 'Tracked in this browser only. Each 5 seconds you play counts once; skipping ahead does not count. 90% counts as watched.'));
    container.append(frame, panel);
    reset.addEventListener('click', () => { st.b = '0'.repeat(n); st.last = 0; save(id, st, true); paint(); });
    paint();

    if (location.protocol === 'file:') {
      frame.replaceChildren(h('div', { class: 'try-empty' },
        h('p', {}, 'YouTube does not play inside pages opened from disk.'),
        h('p', {}, 'Open the workbook at its portless address to watch here: ', h('a', { href: `https://workbook.localhost/indydevdan-learning/workbook/${location.pathname.split('/workbook/')[1] || 'core.html'}` }, 'workbook.localhost'), '.')));
      return { seek: () => false };
    }
    let player = null, timer = null;
    const tick = () => {
      if (!player || !player.getCurrentTime) return;
      const t = player.getCurrentTime(), rate = player.getPlaybackRate ? player.getPlaybackRate() : 1;
      if (t >= 1 && rate <= 2) { const i = Math.min(n - 1, Math.floor(t / BUCKET)); if (st.b[i] !== '1') st.b = st.b.slice(0, i) + '1' + st.b.slice(i + 1); }
      if (t < 1) return; // the player reports 0 before anything plays; keep the resume point
      st.last = t > duration - 15 ? 0 : t; save(id, st); paint();
    };
    api().then(YT => {
      player = new YT.Player(`wv-${id}`, {
        videoId: id, host: 'https://www.youtube-nocookie.com',
        playerVars: { start: Math.floor(st.last || 0), rel: 0, playsinline: 1, origin: location.origin },
        events: {
          onStateChange: e => {
            clearInterval(timer);
            if (e.data === YT.PlayerState.PLAYING) timer = setInterval(tick, 1000);
            else tick();
          }
        }
      });
    });
    addEventListener('pagehide', () => { if (player && player.getCurrentTime) tick(); });
    addEventListener('storage', e => { if (e.key === KEY(id)) { const o = load(id); if (o) { save(id, st); Object.assign(st, load(id)); paint(); } } });
    return { seek: s => { if (!player || !player.seekTo) return false; player.seekTo(s, true); player.playVideo(); frame.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return true; } };
  }

  window.WBWatch = { mount, pct, resumeAt, DONE };
})();
