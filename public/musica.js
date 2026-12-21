/* Tavolo Verde – player musicale 2.0
   Metti i file audio in public/music/<Categoria>/ : ogni sottocartella è una categoria (i file sciolti vanno in "Varie").
   La musica suona solo sul tuo dispositivo. */
(function () {
  const t = (k, p) => (window.TV && TV.t ? TV.t(k, p) : k);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = s => !isFinite(s) || s < 0 ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
  const css = `
  #mp{position:fixed;left:1rem;bottom:1rem;z-index:42;color:#fff}
  #mp .pill{display:flex;align-items:center;gap:.55rem;height:3.5rem;padding:0 .45rem;border-radius:999px;background:rgba(10,30,21,.9);backdrop-filter:blur(12px);
    border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.4);max-width:min(340px,calc(100vw - 6rem));cursor:pointer;position:relative;overflow:hidden}
  #mp .cover{flex:0 0 auto;width:2.6rem;height:2.6rem;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#f6d98b,#c99a2e)}
  #mp .meta{min-width:0;flex:1;display:none;padding-right:.2rem}#mp.has .meta{display:block}
  #mp .ttl{font-size:.85rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #mp .sub{font-size:.7rem;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #mp .pp{flex:0 0 auto;width:2.6rem;height:2.6rem;min-height:0;border-radius:50%;padding:0;font-size:.95rem;display:none}#mp.has .pp{display:inline-flex}
  #mp .bar{position:absolute;left:0;bottom:0;height:3px;background:#e9c46a;width:0;transition:width .25s linear}
  #mp .eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px}#mp .eq i{width:3px;background:#3d2b00;border-radius:2px;height:5px}
  #mp.playing .eq i{animation:mpeq .9s infinite ease-in-out}#mp.playing .eq i:nth-child(2){animation-delay:.2s}#mp.playing .eq i:nth-child(3){animation-delay:.4s}
  #mp .tr .eq i{background:#f6d98b}
  @keyframes mpeq{0%,100%{height:4px}50%{height:14px}}
  #mp .sheet{position:absolute;left:0;bottom:4.2rem;width:min(400px,calc(100vw - 2rem));max-height:min(620px,calc(100vh - 7rem));display:flex;flex-direction:column;gap:.75rem;
    padding:1rem;border-radius:22px;background:rgba(12,34,24,.97);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.12);box-shadow:0 20px 50px rgba(0,0,0,.55);animation:mpUp .25s cubic-bezier(.2,.8,.2,1)}
  @keyframes mpUp{from{opacity:0;transform:translateY(16px)}}
  #mp .sheet[hidden]{display:none}
  #mp .head{display:flex;align-items:center;gap:.6rem}#mp .head h3{margin:0;font-size:1.05rem;flex:1}
  #mp .x{min-height:0;width:2.2rem;height:2.2rem;padding:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;box-shadow:none}
  #mp .cats{display:flex;gap:.4rem;overflow-x:auto;padding-bottom:.2rem;scrollbar-width:none}#mp .cats::-webkit-scrollbar{display:none}
  #mp .cats button{flex:0 0 auto;min-height:34px;padding:.3em .9em;border-radius:999px;font-size:.82rem;background:rgba(255,255,255,.08);color:#fff;box-shadow:none;border:1px solid rgba(255,255,255,.12)}
  #mp .cats button.on{background:#e9c46a;color:#3d2b00;border-color:#e9c46a}
  #mp .list{overflow-y:auto;flex:1;min-height:4rem;max-height:250px;margin:0 -.3rem;padding:0 .3rem}
  #mp .tr{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:.7rem;width:100%;padding:.55rem .6rem;border-radius:12px;cursor:pointer;font-size:.9rem}
  #mp .tr:hover{background:rgba(255,255,255,.07)}#mp .tr.on{background:rgba(233,196,106,.16);color:#f6d98b;font-weight:700}
  #mp .tr .n{width:1.4rem;text-align:center;opacity:.55;font-size:.78rem}#mp .tr.on .n{opacity:1}
  #mp .tr .tt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mp .tr .c{font-size:.7rem;opacity:.55}
  #mp .now{text-align:center}#mp .now b{display:block;font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mp .now small{opacity:.6}
  #mp .seek{display:flex;align-items:center;gap:.6rem;font-size:.75rem;font-variant-numeric:tabular-nums}
  #mp input[type=range]{-webkit-appearance:none;appearance:none;flex:1;height:22px;background:transparent;padding:0;border:0;min-height:0;cursor:pointer}
  #mp input[type=range]:focus{box-shadow:none}
  #mp input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:5px;background:linear-gradient(90deg,#e9c46a var(--p,0%),rgba(255,255,255,.2) var(--p,0%))}
  #mp input[type=range]::-moz-range-track{height:5px;border-radius:5px;background:linear-gradient(90deg,#e9c46a var(--p,0%),rgba(255,255,255,.2) var(--p,0%))}
  #mp input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;margin-top:-5.5px;box-shadow:0 2px 6px rgba(0,0,0,.4)}
  #mp input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:0}
  #mp .ctrl{display:flex;align-items:center;justify-content:center;gap:.6rem}
  #mp .ctrl button{min-height:0;width:2.8rem;height:2.8rem;padding:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;box-shadow:none;font-size:1rem;position:relative}
  #mp .ctrl button.big{width:3.6rem;height:3.6rem;font-size:1.25rem;background:linear-gradient(180deg,#f6d98b,#e9c46a 45%,#c99a2e);color:#3d2b00}
  #mp .ctrl button.on{color:#e9c46a;background:rgba(233,196,106,.2);box-shadow:inset 0 0 0 1.5px #e9c46a}
  #mp .ctrl .rep1::after{content:"1";position:absolute;font-size:.62rem;font-weight:900;right:.35rem;top:.3rem;color:#e9c46a}
  #mp .vol{display:flex;align-items:center;gap:.5rem;font-size:.9rem}
  #mp .empty{opacity:.75;font-size:.85rem;line-height:1.45;padding:.5rem}
  @media(max-width:520px){#mp .sheet{position:fixed;left:.5rem;right:.5rem;bottom:5rem;width:auto}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const root = document.createElement('div'); root.id = 'mp';
  root.innerHTML = `<div class="sheet" hidden></div>
    <div class="pill" role="button" tabindex="0" aria-label="Music"><span class="cover"><span class="eq"><i></i><i></i><i></i></span></span>
    <span class="meta"><div class="ttl"></div><div class="sub"></div></span><button type="button" class="pp" aria-label="play/pause">▶</button><span class="bar"></span></div>`;
  document.body.appendChild(root);
  const sheet = root.querySelector('.sheet'), pill = root.querySelector('.pill');
  const audio = new Audio(); audio.preload = 'metadata';
  let cats = [], loaded = false, cat = LS.get('tv_mcat2', '*'), list = [], cur = null, shuffle = LS.get('tv_mshuf2', false), repeat = LS.get('tv_mrep', 'all'), dragging = false;
  audio.volume = LS.get('tv_mvol2', 0.7);
  const saved = LS.get('tv_mpos', null);
  const catName = n => n === '*' ? t('mus.all') : n === '' ? t('mus.misc') : n.split('/').join(' › ');
  const allTracks = () => cats.flatMap(c => c.tracks.map(tr => Object.assign({ cat: c.name }, tr)));
  const buildList = () => { list = cat === '*' ? allTracks() : ((cats.find(c => c.name === cat) || { tracks: [] }).tracks.map(tr => Object.assign({ cat }, tr))); };
  async function load() {
    if (loaded) return;
    try { const r = await fetch('/api/music'); cats = (await r.json()).cats || []; } catch { cats = []; }
    if (cat !== '*' && !cats.some(c => c.name === cat)) cat = '*';
    loaded = true; buildList();
    if (!cur && saved) {   // riprende dal punto in cui eri rimasto (senza partire da solo)
      const f = allTracks().find(x => x.url === saved.url);
      if (f) { cur = f; audio.src = f.url; audio.addEventListener('loadedmetadata', () => { if (saved.time < audio.duration - 2) audio.currentTime = saved.time; }, { once: true }); }
    }
    drawSheet(); drawPill();
  }
  function drawPill() {
    root.classList.toggle('has', !!cur); root.classList.toggle('playing', !audio.paused);
    pill.querySelector('.ttl').textContent = cur ? cur.title : '';
    pill.querySelector('.sub').textContent = cur ? catName(cur.cat) : '';
    pill.querySelector('.pp').textContent = audio.paused ? '▶' : '❚❚';
    pill.querySelector('.bar').style.width = audio.duration ? (audio.currentTime / audio.duration * 100) + '%' : '0';
  }
  function drawSheet() {
    if (sheet.hidden) return;
    const total = cats.reduce((a, c) => a + c.tracks.length, 0);
    sheet.innerHTML = `<div class="head"><h3>🎵 ${t('mus.title')}</h3><button type="button" class="x" data-m="close" aria-label="${t('close')}">✕</button></div>
      ${cats.length ? `<div class="cats">${[['*', total], ...cats.map(c => [c.name, c.tracks.length])].map(([n, k]) => `<button type="button" data-cat="${esc(n)}" class="${n === cat ? 'on' : ''}">${esc(catName(n))} · ${k}</button>`).join('')}</div>` : ''}
      <div class="list">${list.length ? list.map((tr, i) => { const on = cur && tr.url === cur.url;
        return `<button type="button" class="tr ${on ? 'on' : ''}" data-i="${i}"><span class="n">${on && !audio.paused ? '<span class="eq"><i></i><i></i><i></i></span>' : i + 1}</span><span class="tt">${esc(tr.title)}</span>${cat === '*' ? `<span class="c">${esc(catName(tr.cat))}</span>` : ''}</button>`; }).join('')
        : `<div class="empty">${loaded ? t('mus.none') : '…'}</div>`}</div>
      <div class="now"><b>${cur ? esc(cur.title) : t('mus.pick')}</b><small>${cur ? esc(catName(cur.cat)) : ''}</small></div>
      <div class="seek"><span class="ct">${fmt(audio.currentTime)}</span><input type="range" class="pos" min="0" max="${audio.duration || 0}" step="0.1" value="${audio.currentTime}" aria-label="seek" ${cur ? '' : 'disabled'}><span class="dt">${fmt(audio.duration)}</span></div>
      <div class="ctrl"><button type="button" data-m="shuf" class="${shuffle ? 'on' : ''}" title="${t('mus.shuffle')}" aria-pressed="${shuffle}">🔀</button>
        <button type="button" data-m="prev" aria-label="prev">⏮</button><button type="button" class="big" data-m="play" aria-label="play">${audio.paused ? '▶' : '❚❚'}</button>
        <button type="button" data-m="next" aria-label="next">⏭</button>
        <button type="button" data-m="rep" class="${repeat !== 'off' ? 'on' : ''} ${repeat === 'one' ? 'rep1' : ''}" title="${repeat === 'one' ? t('mus.repeatOne') : t('mus.repeat')}">🔁</button></div>
      <label class="vol">🔈<input type="range" class="vol-r" min="0" max="1" step="0.02" value="${audio.volume}" aria-label="${t('mus.vol')}">🔊</label>`;
    paintRange(); const on = sheet.querySelector('.tr.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  function paintRange() {
    const pos = sheet.querySelector('.pos'), vol = sheet.querySelector('.vol-r');
    if (pos) { if (!dragging) { pos.max = audio.duration || 0; pos.value = audio.currentTime; } pos.style.setProperty('--p', (audio.duration ? pos.value / audio.duration * 100 : 0) + '%');
      sheet.querySelector('.ct').textContent = fmt(+pos.value); sheet.querySelector('.dt').textContent = fmt(audio.duration); }
    if (vol) vol.style.setProperty('--p', vol.value * 100 + '%');
  }
  function play(tr) {
    if (!tr) return; cur = tr; audio.src = tr.url; audio.play().catch(() => {});
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: tr.title, artist: catName(tr.cat), album: t('title') });
    drawSheet(); drawPill();
  }
  const idx = () => cur ? list.findIndex(x => x.url === cur.url) : -1;
  function next(auto) {
    if (!list.length) return;
    if (auto && repeat === 'one') { audio.currentTime = 0; audio.play(); return; }
    const i = idx();
    if (shuffle && list.length > 1) { let j; do { j = Math.floor(Math.random() * list.length); } while (j === i); return play(list[j]); }
    if (auto && repeat === 'off' && i === list.length - 1) { drawSheet(); drawPill(); return; }
    play(list[(i + 1) % list.length]);
  }
  function prev() { if (audio.currentTime > 4 || !list.length) { audio.currentTime = 0; return; } const i = idx(); play(list[(i - 1 + list.length) % list.length]); }
  function toggle() { if (!cur) return play(shuffle ? list[Math.floor(Math.random() * list.length)] : list[0]); if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
  pill.addEventListener('click', async e => {
    if (e.target.closest('.pp')) { e.stopPropagation(); return toggle(); }
    sheet.hidden = !sheet.hidden; if (!sheet.hidden) { await load(); drawSheet(); }
  });
  pill.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pill.click(); } });
  sheet.addEventListener('click', e => {
    const c = e.target.closest('[data-cat]'); if (c) { cat = c.dataset.cat; LS.set('tv_mcat2', cat); buildList(); return drawSheet(); }
    const tr = e.target.closest('[data-i]'); if (tr) return play(list[+tr.dataset.i]);
    const m = e.target.closest('[data-m]'); if (!m) return;
    ({ close: () => { sheet.hidden = true; }, play: toggle, next: () => next(false), prev,
       shuf: () => { shuffle = !shuffle; LS.set('tv_mshuf2', shuffle); drawSheet(); },
       rep: () => { repeat = repeat === 'all' ? 'one' : repeat === 'one' ? 'off' : 'all'; LS.set('tv_mrep', repeat); drawSheet(); } })[m.dataset.m]();
  });
  sheet.addEventListener('input', e => {
    if (e.target.classList.contains('pos')) { dragging = true; paintRange(); }
    if (e.target.classList.contains('vol-r')) { audio.volume = +e.target.value; LS.set('tv_mvol2', audio.volume); paintRange(); }
  });
  sheet.addEventListener('change', e => { if (e.target.classList.contains('pos')) { audio.currentTime = +e.target.value; dragging = false; } });
  // si chiude solo cliccando fuori dal player (composedPath funziona anche se il contenuto è stato appena ridisegnato)
  document.addEventListener('click', e => { if (!sheet.hidden && !e.composedPath().includes(root)) sheet.hidden = true; });
  let lastSave = 0;
  audio.addEventListener('timeupdate', () => {
    paintRange(); drawPill();
    if (cur && Date.now() - lastSave > 4000) { lastSave = Date.now(); LS.set('tv_mpos', { url: cur.url, time: audio.currentTime }); }
    if ('mediaSession' in navigator && audio.duration && navigator.mediaSession.setPositionState) { try { navigator.mediaSession.setPositionState({ duration: audio.duration, position: audio.currentTime, playbackRate: 1 }); } catch {} }
  });
  audio.addEventListener('loadedmetadata', () => { paintRange(); drawPill(); });
  audio.addEventListener('ended', () => next(true));
  ['play', 'pause'].forEach(ev => audio.addEventListener(ev, () => { drawPill(); drawSheet(); }));
  audio.addEventListener('error', () => { if (cur && list.length > 1) setTimeout(() => next(false), 600); });
  if ('mediaSession' in navigator) {
    const ms = navigator.mediaSession, h = (a, f) => { try { ms.setActionHandler(a, f); } catch {} };
    h('play', () => audio.play()); h('pause', () => audio.pause()); h('nexttrack', () => next(false)); h('previoustrack', prev);
    h('seekto', d => { audio.currentTime = d.seekTime; }); h('seekbackward', () => { audio.currentTime = Math.max(0, audio.currentTime - 10); }); h('seekforward', () => { audio.currentTime += 10; });
  }
  window.addEventListener('langchange', () => { drawSheet(); drawPill(); });
  load();
})();
