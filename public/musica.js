/* Tavolo Verde – player musicale con categorie.
   Metti i file audio in public/music/<Categoria>/ (es. public/music/Musica classica/brano.mp3).
   I file direttamente in public/music/ finiscono nella categoria "Varie". La musica suona solo sul tuo dispositivo. */
(function () {
  const t = (k, p) => (window.TV && TV.t ? TV.t(k, p) : k);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const css = `
  #mus-btn{position:fixed;left:1rem;bottom:1rem;z-index:40;width:3.4rem;height:3.4rem;border-radius:50%;padding:0;font-size:1.5rem}
  #mus-btn.playing{animation:musspin 3s linear infinite}@keyframes musspin{to{transform:rotate(360deg)}}
  #mus-panel{position:fixed;left:1rem;bottom:5rem;width:min(360px,calc(100vw - 2rem));max-height:min(520px,70vh);display:flex;flex-direction:column;z-index:41;padding:.7rem;gap:.5rem}
  #mus-panel h3{margin:0;font-size:1rem}#mus-panel select{width:100%}
  #mus-list{overflow-y:auto;flex:1;min-height:3rem;border-radius:10px;background:#0000000d;padding:.2rem}
  #mus-list button{display:block;width:100%;text-align:left;background:transparent;box-shadow:none;color:inherit;border-radius:8px;padding:.45em .6em;font-weight:500;font-size:.9rem}
  #mus-list button.on{background:#f4c54255;font-weight:800}#mus-list button:hover{background:#0000000f}
  #mus-ctrl{display:flex;gap:.4rem;align-items:center;justify-content:center}#mus-ctrl button{padding:.45em .8em}
  #mus-now{font-size:.8rem;text-align:center;min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #mus-panel .mrow{display:flex;gap:.5rem;align-items:center;font-size:.85rem}#mus-panel input[type=range]{flex:1;padding:0}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const btn = document.createElement('button'); btn.type = 'button'; btn.id = 'mus-btn'; btn.className = 'sec'; btn.textContent = '🎵';
  const panel = document.createElement('div'); panel.id = 'mus-panel'; panel.className = 'panel hidden'; panel.setAttribute('role', 'dialog');
  document.body.append(btn, panel);
  const audio = new Audio(); audio.preload = 'none';
  let cats = [], cat = localStorage.getItem('tv_mcat') ?? '*', list = [], idx = -1, shuffle = localStorage.getItem('tv_mshuf') === '1', loaded = false;
  audio.volume = +(localStorage.getItem('tv_mvol') ?? 0.6);

  const catName = n => n === '*' ? t('mus.all') : n === '' ? t('mus.misc') : n.split('/').join(' › ');
  function buildList() {
    list = cat === '*' ? cats.flatMap(c => c.tracks) : ((cats.find(c => c.name === cat) || { tracks: [] }).tracks);
  }
  async function load() {
    try { const r = await fetch('/api/music'); cats = (await r.json()).cats || []; } catch { cats = []; }
    if (cat !== '*' && !cats.some(c => c.name === cat)) cat = '*';
    loaded = true; buildList(); draw();
  }
  function draw() {
    const cur = list[idx];
    panel.innerHTML = `<h3>🎵 ${t('mus.title')}</h3>
      ${cats.length ? `<label class="mrow"><span>${t('mus.cat')}</span><select id="mus-cat">
        <option value="*">${esc(t('mus.all'))} (${cats.reduce((a, c) => a + c.tracks.length, 0)})</option>
        ${cats.map(c => `<option value="${esc(c.name)}" ${c.name === cat ? 'selected' : ''}>${esc(catName(c.name))} (${c.tracks.length})</option>`).join('')}</select></label>` : ''}
      <div id="mus-list">${list.length ? list.map((tr, i) => `<button type="button" data-i="${i}" class="${cur && tr.url === cur.url && !audio.paused ? 'on' : (cur && tr.url === cur.url ? 'on' : '')}">${cur && tr.url === cur.url ? (audio.paused ? '⏸ ' : '▶ ') : ''}${esc(tr.title)}</button>`).join('')
        : `<p class="tiny muted" style="padding:.5rem">${loaded ? t('mus.none') : '…'}</p>`}</div>
      <div id="mus-now">${cur ? esc(cur.title) : ''}</div>
      <div id="mus-ctrl"><button type="button" class="sec" data-m="prev" aria-label="prev">⏮</button><button type="button" data-m="play" aria-label="play">${audio.paused ? '▶' : '⏸'}</button><button type="button" class="sec" data-m="next" aria-label="next">⏭</button>
        <button type="button" class="${shuffle ? '' : 'ghost'}" data-m="shuf" aria-pressed="${shuffle}" title="${t('mus.shuffle')}">🔀</button></div>
      <label class="mrow">🔊 <input type="range" id="mus-vol" min="0" max="1" step="0.05" value="${audio.volume}" aria-label="${t('mus.vol')}"></label>`;
    const sel = panel.querySelector('#mus-cat');
    if (sel) { sel.value = cat; sel.addEventListener('change', () => { cat = sel.value; localStorage.setItem('tv_mcat', cat); buildList(); idx = -1; draw(); }); }
    panel.querySelector('#mus-vol').addEventListener('input', e => { audio.volume = +e.target.value; localStorage.setItem('tv_mvol', audio.volume); });
    btn.classList.toggle('playing', !audio.paused);
  }
  function play(i) {
    if (!list.length) return;
    idx = (i + list.length) % list.length;
    audio.src = list[idx].url; audio.play().catch(() => {}); draw();
  }
  const next = () => play(shuffle && list.length > 1 ? (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length : idx + 1);
  panel.addEventListener('click', e => {
    const tr = e.target.closest('[data-i]'); if (tr) return play(+tr.dataset.i);
    const m = e.target.closest('[data-m]'); if (!m) return;
    const a = m.dataset.m;
    if (a === 'play') { if (idx < 0 || !audio.src) play(shuffle ? Math.floor(Math.random() * list.length) : 0); else if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
    if (a === 'next') next();
    if (a === 'prev') play(audio.currentTime > 4 ? idx : idx - 1);
    if (a === 'shuf') { shuffle = !shuffle; localStorage.setItem('tv_mshuf', shuffle ? '1' : '0'); draw(); }
  });
  audio.addEventListener('ended', next);
  audio.addEventListener('play', draw); audio.addEventListener('pause', draw);
  audio.addEventListener('error', () => { if (list.length > 1) setTimeout(next, 500); });
  btn.addEventListener('click', () => { const open = panel.classList.toggle('hidden') === false; if (open) load(); });
  window.addEventListener('langchange', () => { if (!panel.classList.contains('hidden')) draw(); });
  btn.title = t('mus.title'); btn.setAttribute('aria-label', t('mus.title'));
})();
