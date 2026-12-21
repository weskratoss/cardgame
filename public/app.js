/* Tavolo Verde – client: home, sala, chat, connessione */
(function () {
  const { t } = TV;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GAME_META = {
    briscola: { em: '🗡️', cat: 'it' }, tressette: { em: '3️⃣', cat: 'it' }, scopa: { em: '🧹', cat: 'it' },
    hearts: { em: '❤️', cat: 'fr' }, scala40: { em: '🪜', cat: 'fr' }, burraco: { em: '🎴', cat: 'fr' },
    uno: { em: '🌈', cat: 'fun' }, lostcities: { em: '🧭', cat: 'fun' }
  };
  const ORDER = ['briscola', 'tressette', 'scopa', 'hearts', 'scala40', 'burraco', 'uno', 'lostcities'];
  const SEATS = { briscola: [2, 4], tressette: [2, 4], scopa: [2, 4], hearts: [2, 4], uno: [2, 8], scala40: [2, 6], burraco: [2, 4], lostcities: [2, 2] };
  let pid = localStorage.getItem('tv_pid');
  if (!pid) { pid = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)); localStorage.setItem('tv_pid', pid); }
  let S = null, code = null, es = null, pollT = null, chatOpen = false, seenChat = 0, lastChatKey = '', rulesFor = null;
  const UI = { game: null };   // stato locale dell'interfaccia di gioco (selezioni ecc.)

  function toast(msg) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }
  async function post(path, body) {
    try { const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return await r.json(); }
    catch { return { err: 'e.net' }; }
  }
  async function act(type, extra) {
    const r = await post('/api/act', Object.assign({ code, pid, type }, extra || {}));
    if (r.err) { toast(t(r.err)); if (r.err === 'e.room') leave(true); return false; }
    return true;
  }
  const move = m => act('move', { m });

  /* ---------- connessione ---------- */
  function connect(c) {
    code = c; localStorage.setItem('tv_room', c);
    history.replaceState(null, '', '?room=' + c);
    stopConn();
    if (window.EventSource) {
      es = new EventSource(`/api/events?code=${encodeURIComponent(c)}&pid=${encodeURIComponent(pid)}`);
      es.onmessage = e => apply(JSON.parse(e.data));
      es.onerror = async () => {
        const r = await fetch(`/api/state?code=${c}&pid=${encodeURIComponent(pid)}`).catch(() => null);
        if (r && r.status === 404) { toast(t('e.room')); leave(true); }
        else if (es && es.readyState === 2) { es = null; startPoll(); }
      };
    } else startPoll();
  }
  function startPoll() {
    clearInterval(pollT);
    pollT = setInterval(async () => {
      const r = await fetch(`/api/state?code=${code}&pid=${encodeURIComponent(pid)}`).catch(() => null);
      if (!r) return; if (r.status === 404) { toast(t('e.room')); return leave(true); }
      apply(await r.json());
    }, 1500);
  }
  function stopConn() { if (es) es.close(); es = null; clearInterval(pollT); }
  function apply(s) {
    if (S && s.rev < S.rev && s.code === S.code) return;
    if (!S || S.game !== s.game || S.phase !== s.phase) { UI.game = {}; }
    S = s; render(); renderChat();
  }
  async function leave(silent) {
    if (!silent && code) await post('/api/act', { code, pid, type: 'leave' });
    stopConn(); S = null; code = null; localStorage.removeItem('tv_room');
    history.replaceState(null, '', location.pathname); render(); renderChat();
  }

  /* ---------- home ---------- */
  function gameTiles(active, clickable) {
    const cats = ['it', 'fr', 'fun'];
    return cats.map(c => `<div class="cat">${t('cat.' + c)}</div><div class="tiles">${ORDER.filter(g => GAME_META[g].cat === c).map(g => {
      const [a, b] = SEATS[g];
      return `<button type="button" class="tile ${g === active ? 'on' : ''}" data-${clickable ? 'pick' : 'rules'}="${g}">
        <span class="em">${GAME_META[g].em}</span><b>${t('g.' + g)}</b><small>${t('d.' + g)}</small><small>👥 ${a === b ? a : a + '–' + b} ${t('players')}</small></button>`;
    }).join('')}</div>`).join('');
  }
  function home() {
    const name = esc(localStorage.getItem('tv_name') || '');
    const q = new URLSearchParams(location.search).get('room') || '';
    return `<div class="welcome">
      <div class="fan">${TV.card('h1', {})}${TV.card('D1', {})}${TV.card('s1', {})}</div>
      <h2>${t('title')}</h2><p class="tag">${t('subtitle')}</p>
      <div class="panel">
        <div class="field"><label for="nm">${t('yourName')}</label>
          <input id="nm" maxlength="20" value="${name}" placeholder="${t('namePh')}" autocomplete="nickname"></div>
        <button type="button" id="create" class="btn-block">✨ ${t('create')}</button>
        <div class="divider">${t('haveCode')}</div>
        <div class="row"><input id="code" class="code" maxlength="5" placeholder="${t('codePh')}" value="${esc(q)}" autocapitalize="characters" autocomplete="off">
          <button type="button" class="sec" id="join">${t('join')} →</button></div>
      </div>
      <div class="foot"><span>🃏 ${t('foot1')}</span><span>🔒 ${t('foot2')}</span><span>💬 ${t('foot3')}</span></div>
    </div>`;
  }
  async function doCreate() {
    const name = $('#nm').value.trim(); if (!name) return toast(t('e.name'));
    localStorage.setItem('tv_name', name);
    const r = await post('/api/create', { name, pid }); if (r.err) return toast(t(r.err)); connect(r.code);
  }
  async function doJoin(c) {
    const name = ($('#nm') ? $('#nm').value : localStorage.getItem('tv_name') || '').trim(); if (!name) return toast(t('e.name'));
    c = (c || $('#code').value).trim().toUpperCase(); if (c.length < 4) return toast(t('e.code'));
    localStorage.setItem('tv_name', name);
    const r = await post('/api/join', { name, pid, code: c });
    if (r.err) { toast(t(r.err)); if (r.err === 'e.code') { localStorage.removeItem('tv_room'); history.replaceState(null, '', location.pathname); } return; }
    connect(r.code);
  }

  /* ---------- sala ---------- */
  const isHost = () => S && S.hostId === pid;
  function topbar() {
    const winsTxt = S.seats.map((x, i) => x ? `${esc(x.name)} ${S.wins[i] || 0}` : '').filter(Boolean).join(' · ');
    return `<div class="topbar"><span class="codebadge">🔑 ${S.code}</span>
      <button type="button" class="sec sm" data-act="copy">🔗 ${t('copy')}</button>
      <span class="gametitle">${GAME_META[S.game].em} ${t('g.' + S.game)}</span><span class="sp" style="flex:1"></span>
      <button type="button" class="ghost sm" data-act="rules">📖 ${t('rules')}</button>
      ${S.phase === 'play' && isHost() ? `<button type="button" class="ghost sm" data-act="lobby">↩ ${t('toLobby')}</button>` : ''}
      <button type="button" class="ghost sm" data-act="leave">🚪 ${t('leave')}</button></div>
      ${S.phase === 'play' ? `<div class="wins">🏆 ${t('wins')}: ${winsTxt}</div>` : ''}`;
  }
  function lobby() {
    const host = isHost(), cat = S.catalog.find(c => c.id === S.game);
    const seatRows = S.seats.map((x, i) => {
      const team = S.teams ? (i % 2 ? 'teamB' : 'teamA') : '';
      let body;
      if (!x) body = `<span class="nm muted">${t('free')}</span>${S.mySeat !== i ? `<button type="button" class="sm sec" data-seat="${i}">${t('sit')}</button>` : ''}${host ? `<button type="button" class="sm" data-bot="${i}">${t('addBot')}</button>` : ''}`;
      else if (x.bot) body = `<span class="nm">${esc(x.name)}</span>${host ? `<button type="button" class="sm ghost" data-unbot="${i}">${t('removeBot')}</button>` : ''}`;
      else body = `<span class="nm"><span class="dot ${x.online ? '' : 'off'}"></span>${esc(x.name)}${x.id === pid ? ` (${t('you')})` : ''}${x.id === S.hostId ? ` 👑` : ''}</span>
        ${x.id === pid ? `<button type="button" class="sm ghost" data-act="stand">${t('standUp')}</button>` : ''}${host && x.id !== pid && !x.online ? `<button type="button" class="sm" data-bot="${i}">${t('addBot')}</button>` : ''}`;
      return `<div class="seatrow ${team}"><span class="tiny muted">#${i + 1}${S.teams ? ' · ' + t('team') + ' ' + (i % 2 ? 'B' : 'A') : ''}</span>${body}</div>`;
    }).join('');
    const spect = S.players.filter(p => p.seat < 0);
    const optsHtml = cat.opts.map(o => `<div class="opts"><span class="tiny"><b>${t('opt.' + o.id)}</b></span>${o.vals.map(v =>
      `<button type="button" class="chip ${S.opts[o.id] === v ? 'on' : ''}" ${host ? `data-opt="${o.id}" data-v="${v}"` : 'disabled'}>${v === 0 && o.id === 'target' ? t('opt.target.0') : v}</button>`).join('')}</div>`).join('');
    return `<div class="lobbygrid">
      <div class="panel">${host ? gameTiles(S.game, true).replace(/class="cat"/g, 'class="cat" style="color:var(--ink)"') : `<h3 style="margin:.2rem 0">${GAME_META[S.game].em} ${t('g.' + S.game)}</h3>`}
        <div class="opts"><span class="tiny"><b>${t('numPlayers')}</b></span>${cat.seats.map(n => `<button type="button" class="chip ${S.n === n ? 'on' : ''}" ${host ? `data-n="${n}"` : 'disabled'}>${n}${n === 2 && S.game === 'hearts' ? ' (1 vs 1)' : ''}${n === 4 && cat.teams ? ' (2 vs 2)' : ''}</button>`).join('')}</div>
        ${optsHtml}
        <details ${host ? '' : 'open'}><summary><b>📖 ${t('rules')}</b></summary><ul class="rules">${t('r.' + S.game)}</ul></details></div>
      <div class="panel"><h3 style="margin:.2rem 0 .6rem">🪑 ${t('seats')}</h3><div class="seats">${seatRows}</div>
        ${host ? `<div class="row" style="margin-top:.8rem"><button type="button" class="sec sm" data-act="fillBots">🤖 ${t('fillBots')}</button><span style="flex:1"></span><button type="button" class="hot" data-act="start">▶ ${t('start')}</button></div>`
               : `<p class="muted">${t('waitHost')}</p>`}
        ${spect.length ? `<p class="tiny muted">👀 ${t('spectators')}: ${spect.map(p => esc(p.name)).join(', ')}</p>` : ''}
        <p class="tiny muted">🏆 ${t('wins')}: ${S.seats.map((x, i) => x ? esc(x.name) + ' ' + (S.wins[i] || 0) : '').filter(Boolean).join(' · ')}</p></div></div>`;
  }
  function table() {
    const R = TV.GAMEUI[S.game];
    const ctx = { S, ui: UI.game, move, act, esc, t, toast, rerender: render, pid, host: isHost() };
    let html = R.render(ctx);
    if (S.mySeat < 0) {
      const takeable = S.seats.map((x, i) => x && x.bot ? i : -1).filter(i => i >= 0);
      html = `<div class="info">👀 ${t('spectating')} ${takeable.map(i => `<button type="button" class="sm sec" data-seat="${i}">${t('takeSeat')} ${esc(S.seats[i].name)}</button>`).join(' ')}</div>` + html;
    }
    const off = S.seats.map((x, i) => x && !x.bot && !x.online ? i : -1).filter(i => i >= 0);
    if (off.length && isHost()) html += `<div class="actions">${off.map(i => `<button type="button" class="sm sec" data-bot="${i}">🤖 ${t('replaceBot')}: ${esc(S.seats[i].name)}</button>`).join('')}</div>`;
    return html;
  }
  function rulesOverlay() {
    return `<div class="overlay" data-act="closeRules"><div class="panel" onclick="event.stopPropagation()"><h3 style="margin-top:0">${GAME_META[rulesFor].em} ${t('g.' + rulesFor)}</h3>
      <ul class="rules">${t('r.' + rulesFor)}</ul><div class="actions"><button type="button" data-act="closeRules">${t('close')}</button></div></div></div>`;
  }
  function render() {
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
    document.querySelectorAll('#lang button').forEach(b => b.classList.toggle('on', b.dataset.lang === TV.getLang()));
    $('#chatIn').placeholder = t('chatPh');
    const app = $('#app');
    const focusId = document.activeElement && document.activeElement.id, val = focusId && document.activeElement.value;
    const prev = new Set([...app.querySelectorAll('.stage [data-card]')].map(e => e.dataset.card));
    const myTurn = S && S.g && S.mySeat >= 0 && S.g.actors.includes(S.mySeat) && S.g.state !== 'handEnd' && S.g.state !== 'matchEnd';
    if (!S) app.innerHTML = home();
    else app.innerHTML = topbar() + (S.phase === 'lobby' ? lobby() : `<div class="stage ${myTurn ? 'myturn' : ''}">${table()}</div>`);
    if (prev.size) app.querySelectorAll('.stage [data-card]').forEach(e => { if (!prev.has(e.dataset.card)) e.classList.add('fresh'); });
    if (rulesFor) app.insertAdjacentHTML('beforeend', rulesOverlay());
    if (focusId && $('#' + focusId)) { const e = $('#' + focusId); e.focus(); if (val != null) e.value = val; }
    $('#chatBtn').classList.toggle('hidden', !S);
    if (!S) $('#chat').classList.add('hidden');
    if (S && TV.GAMEUI[S.game] && TV.GAMEUI[S.game].after && S.phase === 'play') TV.GAMEUI[S.game].after({ S, ui: UI.game, t });
  }

  /* ---------- chat ---------- */
  function chatLine(m) {
    if (m.sys) return `<div class="m sys">• ${esc(t(m.k, m.p))}</div>`;
    return `<div class="m"><b>${esc(m.from)}:</b> ${esc(m.text)}</div>`;
  }
  function renderChat() {
    if (!S) { $('#msgs').innerHTML = ''; lastChatKey = ''; return; }
    const last = S.chat.length ? S.chat[S.chat.length - 1].n : 0, key = last + TV.getLang();
    if (key !== lastChatKey) {
      const box = $('#msgs'), atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
      box.innerHTML = S.chat.map(chatLine).join(''); lastChatKey = key;
      if (atBottom || chatOpen) box.scrollTop = box.scrollHeight;
    }
    if (chatOpen) seenChat = last;
    const unread = S.chat.filter(m => m.n > seenChat && !m.sys && m.pid !== pid).length;
    $('#badge').textContent = unread; $('#badge').classList.toggle('hidden', !unread || chatOpen);
  }
  $('#chatBtn').addEventListener('click', () => { chatOpen = !chatOpen; $('#chat').classList.toggle('hidden', !chatOpen); if (chatOpen) { $('#msgs').scrollTop = 1e9; $('#chatIn').focus(); } renderChat(); });
  $('#chatForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#chatIn').value.trim(); if (!v) return; $('#chatIn').value = ''; act('chat', { text: v }); });

  /* ---------- clic ---------- */
  document.addEventListener('click', async e => {
    const lb = e.target.closest('#lang button'); if (lb) { TV.setLang(lb.dataset.lang); return; }
    const el = e.target.closest('[data-act],[data-seat],[data-bot],[data-unbot],[data-pick],[data-n],[data-opt],[data-rules]');
    if (el && $('#app').contains(el) || (el && el.dataset.act === 'closeRules')) {
      const d = el.dataset;
      if (d.rules) { rulesFor = d.rules; return render(); }
      if (d.seat !== undefined) return act('seat', { seat: +d.seat });
      if (d.bot !== undefined) return act('bot', { seat: +d.bot });
      if (d.unbot !== undefined) return act('unbot', { seat: +d.unbot });
      if (d.pick) return act('settings', { game: d.pick });
      if (d.n) return act('settings', { n: +d.n });
      if (d.opt) return act('settings', { opt: { id: d.opt, v: +d.v } });
      switch (d.act) {
        case 'copy': {
          const url = location.origin + '/?room=' + S.code, txt = t('inviteText', { c: S.code }) + '\n' + url;
          if (navigator.share && matchMedia('(pointer:coarse)').matches) { navigator.share({ text: txt }).catch(() => {}); return; }
          try { await navigator.clipboard.writeText(txt); toast(t('copied')); } catch { prompt(t('copy'), url); } return;
        }
        case 'rules': rulesFor = S.game; return render();
        case 'closeRules': rulesFor = null; return render();
        case 'leave': if (confirm(t('backHome'))) leave(); return;
        case 'stand': case 'fillBots': case 'start': case 'lobby': case 'next': return act(d.act);
      }
    }
    if (S && S.phase === 'play' && TV.GAMEUI[S.game]) {
      TV.GAMEUI[S.game].click(e, { S, ui: UI.game, move, act, esc, t, toast, rerender: render, pid, host: isHost() });
    }
    if (!S) {
      if (e.target.closest('#create')) doCreate();
      if (e.target.closest('#join')) doJoin();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !S) { if (e.target.id === 'code') doJoin(); else if (e.target.id === 'nm') { ($('#code').value.trim() ? doJoin() : doCreate()); } }
    if (e.key === 'Escape' && rulesFor) { rulesFor = null; render(); }
  });
  window.addEventListener('langchange', () => { render(); lastChatKey = ''; renderChat(); });

  /* avvio: rientra nell'ultima stanza o apre l'invito */
  const qRoom = new URLSearchParams(location.search).get('room'), saved = localStorage.getItem('tv_room'), savedName = localStorage.getItem('tv_name');
  render();
  if (savedName && (qRoom || saved)) doJoin((qRoom || saved).toUpperCase());
  TV.esc = esc;
})();
