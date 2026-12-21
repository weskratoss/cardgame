/* 🎵 Lettore musicale – mette in riproduzione i file audio della cartella public/music.
   Funziona da solo: basta aggiungere in index.html, prima di </body>, la riga  <script src="/musica.js"></script> */
(function () {
  'use strict';
  if (window.__musica) return; window.__musica = true;
  const LS = (k, v) => v === undefined ? localStorage.getItem('musica-' + k) : localStorage.setItem('musica-' + k, v);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const title = f => { let t = f.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim(); try { t = decodeURIComponent(t); } catch (e) {} return t; };

  const css = `
  #mu-fab{position:fixed;left:16px;bottom:18px;z-index:45;width:56px;height:56px;border-radius:50%;border:0;cursor:pointer;font-size:1.5rem;
    background:linear-gradient(180deg,#7c4dff,#512da8);color:#fff;box-shadow:0 6px 18px #0008;display:grid;place-items:center}
  #mu-fab.on{animation:mu-pulse 1.6s infinite}
  @keyframes mu-pulse{0%,100%{box-shadow:0 6px 18px #0008,0 0 0 0 #b388ff99}50%{box-shadow:0 6px 18px #0008,0 0 0 10px #b388ff00}}
  #mu-fab:focus-visible,#mu-panel button:focus-visible{outline:3px solid #ffc83d;outline-offset:2px}
  #mu-panel{position:fixed;left:12px;bottom:84px;z-index:46;width:min(340px,calc(100vw - 24px));max-height:70vh;display:flex;flex-direction:column;
    background:#1e1433f2;color:#fff;border:1px solid #ffffff2e;border-radius:20px;padding:14px;box-shadow:0 14px 40px #000a;font-family:system-ui,sans-serif;backdrop-filter:blur(8px)}
  #mu-panel[hidden]{display:none}
  #mu-panel h3{margin:0 0 6px;font-size:1rem;display:flex;justify-content:space-between;align-items:center}
  .mu-now{font-weight:800;font-size:1rem;margin:4px 0 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mu-time{font-size:.78rem;opacity:.75;display:flex;justify-content:space-between}
  #mu-seek,#mu-vol{width:100%;accent-color:#b388ff;margin:6px 0}
  .mu-ctl{display:flex;justify-content:center;align-items:center;gap:10px;margin:6px 0}
  .mu-ctl button,.mu-x{border:0;border-radius:50%;width:44px;height:44px;background:#ffffff1f;color:#fff;font-size:1.15rem;cursor:pointer}
  .mu-ctl .mu-play{width:58px;height:58px;font-size:1.5rem;background:linear-gradient(180deg,#b388ff,#7c4dff)}
  .mu-ctl .mu-sh.on{background:#ffc83d;color:#3a2800}
  .mu-x{width:34px;height:34px;font-size:.95rem}
  .mu-vol{display:flex;align-items:center;gap:8px;font-size:.9rem}
  .mu-list{overflow:auto;margin-top:6px;border-top:1px solid #ffffff22;padding-top:6px}
  .mu-list button{display:block;width:100%;text-align:left;border:0;background:transparent;color:#fff;padding:8px 10px;border-radius:10px;cursor:pointer;font-size:.92rem}
  .mu-list button:hover{background:#ffffff14}.mu-list button.cur{background:#b388ff44;font-weight:800}
  .mu-empty{font-size:.9rem;opacity:.85;line-height:1.4}
  @media (prefers-reduced-motion:reduce){#mu-fab.on{animation:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const fab = document.createElement('button');
  fab.id = 'mu-fab'; fab.type = 'button'; fab.setAttribute('aria-label', 'Musica'); fab.textContent = '🎵'; fab.hidden = true;
  const panel = document.createElement('div');
  panel.id = 'mu-panel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Lettore musicale');
  document.body.appendChild(fab); document.body.appendChild(panel);

  const audio = new Audio(); audio.preload = 'none';
  let tracks = [], idx = +(LS('idx') || 0), shuffle = LS('shuffle') === '1', wantPlay = LS('on') === '1';
  audio.volume = Math.min(1, Math.max(0, parseFloat(LS('vol') || '0.4')));
  const fmt = s => !isFinite(s) ? '0:00' : Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const src = i => '/music/' + encodeURIComponent(tracks[i]);

  function load(i, play) {
    if (!tracks.length) return;
    idx = (i + tracks.length) % tracks.length; LS('idx', idx);
    audio.src = src(idx);
    if (play) start();
    draw();
    if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: title(tracks[idx]), artist: 'La nostra musica' }); } catch (e) {}
  }
  function start() {
    if (!tracks.length) return;
    if (!audio.src) audio.src = src(idx);
    const p = audio.play();
    if (p && p.catch) p.catch(() => { /* il browser vuole prima un tocco: riproverà al primo tocco */ });
    wantPlay = true; LS('on', '1');
  }
  function stop() { audio.pause(); wantPlay = false; LS('on', '0'); }
  function next(step) {
    if (!tracks.length) return;
    if (shuffle && tracks.length > 1) { let j; do { j = Math.floor(Math.random() * tracks.length); } while (j === idx); load(j, true); }
    else load(idx + (step || 1), true);
  }
  audio.addEventListener('ended', () => next(1));
  audio.addEventListener('error', () => { if (wantPlay && tracks.length > 1) setTimeout(() => next(1), 800); });
  ['play', 'pause'].forEach(e => audio.addEventListener(e, draw));
  audio.addEventListener('timeupdate', () => {
    const s = document.getElementById('mu-seek'), t = document.getElementById('mu-t');
    if (s && !s.matches(':active')) s.value = audio.duration ? audio.currentTime / audio.duration * 1000 : 0;
    if (t) t.textContent = fmt(audio.currentTime) + ' / ' + fmt(audio.duration);
  });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('play', start);
      navigator.mediaSession.setActionHandler('pause', stop);
      navigator.mediaSession.setActionHandler('nexttrack', () => next(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => next(-1));
    } catch (e) {}
  }
  // i browser bloccano l'audio automatico: se la musica era accesa, riparte al primo tocco
  document.addEventListener('pointerdown', function once() { if (wantPlay && audio.paused && tracks.length) start(); document.removeEventListener('pointerdown', once); }, true);

  function draw() {
    fab.classList.toggle('on', !audio.paused);
    fab.textContent = audio.paused ? '🎵' : '🎶';
    if (panel.hidden) return;
    if (!tracks.length) {
      panel.innerHTML = `<h3>🎵 Musica <button type="button" class="mu-x" data-mu="close" aria-label="Chiudi">✕</button></h3>
        <div class="mu-empty">Nessuna canzone trovata.<br>Carica i tuoi file <b>.mp3</b> nella cartella <b>public/music</b> del sito.</div>`;
      return;
    }
    panel.innerHTML = `<h3>🎵 La nostra musica <button type="button" class="mu-x" data-mu="close" aria-label="Chiudi">✕</button></h3>
      <div class="mu-now" title="${esc(title(tracks[idx]))}">${esc(title(tracks[idx]))}</div>
      <input id="mu-seek" type="range" min="0" max="1000" value="${audio.duration ? audio.currentTime / audio.duration * 1000 : 0}" aria-label="Posizione">
      <div class="mu-time"><span id="mu-t">${fmt(audio.currentTime)} / ${fmt(audio.duration)}</span><span>${idx + 1} di ${tracks.length}</span></div>
      <div class="mu-ctl">
        <button type="button" class="mu-sh ${shuffle ? 'on' : ''}" data-mu="shuffle" aria-label="Ordine casuale" title="Ordine casuale">🔀</button>
        <button type="button" data-mu="prev" aria-label="Precedente">⏮</button>
        <button type="button" class="mu-play" data-mu="toggle" aria-label="${audio.paused ? 'Riproduci' : 'Pausa'}">${audio.paused ? '▶' : '⏸'}</button>
        <button type="button" data-mu="next" aria-label="Successiva">⏭</button>
      </div>
      <label class="mu-vol">🔈<input id="mu-vol" type="range" min="0" max="100" value="${Math.round(audio.volume * 100)}" aria-label="Volume">🔊</label>
      <div class="mu-list">${tracks.map((t, i) => `<button type="button" class="${i === idx ? 'cur' : ''}" data-mu="pick" data-i="${i}">${i === idx && !audio.paused ? '🔊 ' : ''}${esc(title(t))}</button>`).join('')}</div>`;
  }
  fab.addEventListener('click', () => { panel.hidden = !panel.hidden; draw(); });
  panel.addEventListener('click', e => {
    const b = e.target.closest('[data-mu]'); if (!b) return;
    const a = b.dataset.mu;
    if (a === 'close') { panel.hidden = true; return; }
    if (a === 'toggle') { audio.paused ? start() : stop(); }
    if (a === 'next') next(1);
    if (a === 'prev') { if (audio.currentTime > 4) audio.currentTime = 0; else load(idx - 1, true); }
    if (a === 'shuffle') { shuffle = !shuffle; LS('shuffle', shuffle ? '1' : '0'); draw(); }
    if (a === 'pick') load(+b.dataset.i, true);
  });
  panel.addEventListener('input', e => {
    if (e.target.id === 'mu-vol') { audio.volume = e.target.value / 100; LS('vol', audio.volume); }
    if (e.target.id === 'mu-seek' && audio.duration) audio.currentTime = e.target.value / 1000 * audio.duration;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; } });

  fetch('/api/music', { cache: 'no-store' }).then(r => r.ok ? r.json() : { tracks: [] }).then(d => {
    tracks = Array.isArray(d.tracks) ? d.tracks : [];
    if (idx >= tracks.length) idx = 0;
    fab.hidden = false;           // il pulsante appare sempre: se non ci sono canzoni spiega come aggiungerle
    if (tracks.length) audio.src = src(idx);
    draw();
  }).catch(() => { fab.hidden = false; draw(); });
})();
