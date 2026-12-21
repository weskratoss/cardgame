/* Tavolo Verde – client: home, sala, chat, connessione */
(function () {
  const { t } = TV;
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const GAME_META = {
    briscola: { em: '🗡️', cat: 'it', c1: '#5e1414', c2: '#b8322a', demo: ['D1', 'C3', 'B10'] },
    tressette: { em: '🎯', cat: 'it', c1: '#14285e', c2: '#2f63b8', demo: ['S3', 'S2', 'S1'] },
    scopa: { em: '🧹', cat: 'it', c1: '#5a3d0e', c2: '#c48a1f', demo: ['D7', 'C7', 'B7'] },
    hearts: { em: '❤️', cat: 'fr', c1: '#6b0f2a', c2: '#d63a62', demo: ['s12', 'h14', 'h10'] },
    scala40: { em: '🪜', cat: 'fr', c1: '#0f4a36', c2: '#2a9466', demo: ['c5a', 'c6a', 'c7a'] },
    burraco: { em: '🎴', cat: 'fr', c1: '#33175a', c2: '#7446b3', demo: ['j1a', 's2a', 'd13a'] },
    uno: { em: '🌈', cat: 'fun', c1: '#b3121b', c2: '#f08a1c', demo: ['u:r:7:a', 'u:k:f:1', 'u:b:s:a'] },
    lostcities: { em: '🧭', cat: 'fun', c1: '#4a3215', c2: '#b5833b', demo: ['x:y:0:1', 'x:b:7:1', 'x:r:10:1'] }
  };
  /* ---------- effetti sonori sintetizzati (nessun file) ---------- */
  const SFX = (() => {
    let ac = null, on = localStorage.getItem('tv_sfx') !== '0';
    const A = () => (ac = ac || new (window.AudioContext || window.webkitAudioContext)());
    function noise(dur, freq, gain) {
      const a = A(), n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .9; g.gain.value = gain;
      src.connect(f).connect(g).connect(a.destination); src.start();
    }
    function tone(freq, delay, dur, gain) {
      const a = A(), o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + delay;
      o.type = 'sine'; o.frequency.value = freq; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .05);
    }
    return {
      play(k) { if (!on) return; try { if (k === 'card') noise(.1, 2200, .7); if (k === 'deal') noise(.07, 3400, .35); if (k === 'turn') { tone(660, 0, .18, .07); tone(990, .12, .25, .06); } } catch {} },
      toggle() { on = !on; localStorage.setItem('tv_sfx', on ? '1' : '0'); return on; }, get on() { return on; }
    };
  })();
  let lobbyCat = 'all', wasMyTurn = false;
  function cover(g, big) {
    const m = GAME_META[g];
    return `<div class="cover ${big ? 'big' : ''}" style="--c1:${m.c1};--c2:${m.c2}"><span class="cv-em">${m.em}</span>
      <div class="cv-fan">${m.demo.map(c => TV.card(c, big ? { sm: true } : { xs: true })).join('')}</div></div>`;
  }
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
  const optLabel = (id, v) => { const k = 'opt.' + id + '.' + v, x = t(k); return x === k ? v : x; };
  function lobby() {
    const host = isHost(), cat = S.catalog.find(c => c.id === S.game), m = GAME_META[S.game];
    const seatsLabel = g => { const [a, b] = SEATS[g]; return a === b ? a : a + '–' + b; };
    // 1) scelta del gioco (solo host)
    const tabs = [['all', '✨ ' + t('allGames')], ['it', '🪙 ' + t('tabIt')], ['fr', '♠️ ' + t('tabFr')], ['fun', '🎉 ' + t('tabFun')]];
    const picker = host ? `<section class="picker"><div class="pk-head"><h3>🎲 ${t('pickGame')}</h3>
        <div class="tabs">${tabs.map(([k, l]) => `<button type="button" class="${lobbyCat === k ? 'on' : ''}" data-ltab="${k}">${l}</button>`).join('')}</div></div>
      <div class="gtiles">${ORDER.filter(g => lobbyCat === 'all' || GAME_META[g].cat === lobbyCat).map(g => {
        const c = S.catalog.find(x => x.id === g);
        return `<button type="button" class="gtile ${g === S.game ? 'on' : ''}" data-pick="${g}">${cover(g)}
          <div class="gt-body"><b>${t('g.' + g)}</b><small>${t('d.' + g)}</small>
          <span class="gt-meta">👥 ${seatsLabel(g)}${c.teams ? ' · ' + t('teamsTag') : ''}</span></div>${g === S.game ? '<span class="gt-check">✓</span>' : ''}</button>`;
      }).join('')}</div></section>` : '';
    // 2) scheda del gioco scelto
    const optsHtml = cat.opts.map(o => `<div class="opts"><span class="tiny">${t('opt.' + o.id)}</span>${o.vals.map(v =>
      `<button type="button" class="chip ${S.opts[o.id] === v ? 'on' : ''}" ${host ? `data-opt="${o.id}" data-v="${v}"` : 'disabled'}>${optLabel(o.id, v)}</button>`).join('')}</div>`).join('');
    const hero = `<section class="panel gamehero">${cover(S.game, true)}<div class="gh-body">
        <div class="gh-cat">${t('cat.' + m.cat)}</div><h2>${t('g.' + S.game)}</h2><p class="muted">${t('d.' + S.game)}</p>
        <div class="opts"><span class="tiny">${t('numPlayers')}</span>${cat.seats.map(n => `<button type="button" class="chip ${S.n === n ? 'on' : ''}" ${host ? `data-n="${n}"` : 'disabled'}>${n}${n === 2 && S.game === 'hearts' ? ' · 1 vs 1' : ''}${n === 4 && cat.teams ? ' · 2 vs 2' : ''}</button>`).join('')}</div>
        ${optsHtml}
        <details><summary>📖 ${t('rules')}</summary><ul class="rules">${t('r.' + S.game)}</ul></details></div></section>`;
    // 3) il tavolo con i posti
    const n = S.n, filled = S.seats.filter(Boolean).length, AVC = ['#e76f51', '#2a9d8f', '#d4a72c', '#8e7dbe', '#f4a261', '#4ea8de', '#d62828', '#43aa8b'];
    const chairs = S.seats.map((x, i) => {
      const ang = Math.PI / 2 + i * 2 * Math.PI / n, left = 50 + 41 * Math.cos(ang), top = 50 + 38 * Math.sin(ang);
      const team = S.teams ? (i % 2 ? 'tB' : 'tA') : '', me = x && !x.bot && x.id === pid;
      let avatar, name, btns = '';
      if (!x) {
        avatar = `<button type="button" class="av empty" ${S.mySeat !== i ? `data-seat="${i}" title="${t('sitHere')}"` : ''}>＋</button>`;
        name = `<span class="muted2">${t('free')}</span>`;
        if (host) btns = `<button type="button" class="mini-b" data-bot="${i}" title="${t('addBot')}">🤖 +</button>`;
      } else if (x.bot) {
        avatar = `<div class="av bot" style="--ac:${AVC[i % 8]}">🤖</div>`; name = esc(x.name.replace(/^🤖\s*/, ''));
        if (host) btns = `<button type="button" class="mini-b" data-unbot="${i}" title="${t('removeBot')}">✕</button>`;
      } else {
        avatar = `<div class="av ${x.online ? '' : 'off'}" style="--ac:${AVC[i % 8]}">${esc(x.name.trim()[0] || '?').toUpperCase()}${x.id === S.hostId ? '<span class="crown">👑</span>' : ''}</div>`;
        name = esc(x.name) + (me ? ` <em>(${t('youTag')})</em>` : '');
        if (me) btns = `<button type="button" class="mini-b" data-act="stand">${t('standUp')}</button>`;
        else if (host && !x.online) btns = `<button type="button" class="mini-b" data-bot="${i}">🤖</button>`;
      }
      return `<div class="lseat ${team} ${me ? 'me' : ''}" style="left:${left.toFixed(1)}%;top:${top.toFixed(1)}%">${avatar}<div class="ln">${name}</div>${btns}</div>`;
    }).join('');
    const spect = S.players.filter(p => p.seat < 0);
    const tableBox = `<section class="panel seatpanel"><h3>🪑 ${t('tableTitle')} <small class="muted">· ${t('seatsN', { n })}</small></h3>
      <div class="ltable"><div class="lfelt"><div class="lf-in"><span class="lf-em">${m.em}</span><b>${t('g.' + S.game)}</b>
        <small>${filled === n ? '✅ ' + t('ready') : t('missing', { k: n - filled })}</small></div></div>${chairs}</div>
      ${host ? `<div class="startbar"><button type="button" class="sec" data-act="fillBots">🤖 ${t('fillBots')}</button>
        <button type="button" class="hot big" data-act="start" ${filled === n ? '' : 'disabled'}>▶ ${t('start')}</button></div>` : `<p class="waithost">⏳ ${t('waitHost')}</p>`}
      ${spect.length ? `<p class="tiny muted">👀 ${t('spectators')}: ${spect.map(p => esc(p.name)).join(', ')}</p>` : ''}
      <p class="tiny muted">🏆 ${t('wins')}: ${S.seats.map((x, i) => x ? esc(x.name) + ' ' + (S.wins[i] || 0) : '').filter(Boolean).join(' · ')}</p></section>`;
    return `<div class="lobby2">${picker}<div class="lobbymain">${hero}${tableBox}</div></div>`;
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
    const keepScroll = ['.gtiles', '.tabs'].map(q => [q, (app.querySelector(q) || {}).scrollLeft || 0]);
    const prev = new Set([...app.querySelectorAll('.stage [data-card]')].map(e => e.dataset.card));
    const rects = new Map();   // posizioni prima del ridisegno: servono alle animazioni (carte che volano)
    app.querySelectorAll('.stage [data-card]').forEach(e => { if (e.closest('.overlay')) return;
      rects.set((e.closest('.hand') ? 'h:' : e.closest('.playslot') ? 'p:' : 't:') + e.dataset.card, e.getBoundingClientRect()); });
    const dp = app.querySelector('.stage .deckpile'); if (dp) rects.set('deck', dp.getBoundingClientRect());
    const myTurn = S && S.g && S.mySeat >= 0 && S.g.actors.includes(S.mySeat) && S.g.state !== 'handEnd' && S.g.state !== 'matchEnd';
    if (!S) app.innerHTML = home();
    else app.innerHTML = topbar() + (S.phase === 'lobby' ? lobby() : `<div class="wood"><div class="stage ${myTurn ? 'myturn' : ''}">${table()}</div></div>`);
    keepScroll.forEach(([q, x]) => { const e = app.querySelector(q); if (e) e.scrollLeft = x; });
    let newTable = 0, newHand = 0;
    if (prev.size) app.querySelectorAll('.stage [data-card]').forEach(e => { if (!prev.has(e.dataset.card) && !e.closest('.overlay')) { e.classList.add('fresh'); if (e.closest('.hand')) newHand++; else newTable++; } });
    if (newTable) SFX.play('card'); else if (newHand) SFX.play('deal');
    if (myTurn && !wasMyTurn) setTimeout(() => SFX.play('turn'), newTable ? 180 : 0);
    wasMyTurn = !!myTurn;
    const sb = $('#sfxBtn'); if (sb) { sb.textContent = SFX.on ? '🔊' : '🔇'; sb.title = t('sfx'); }
    if (rulesFor) app.insertAdjacentHTML('beforeend', rulesOverlay());
    if (focusId && $('#' + focusId)) { const e = $('#' + focusId); e.focus(); if (val != null) e.value = val; }
    $('#chatBtn').classList.toggle('hidden', !S);
    if (!S) $('#chat').classList.add('hidden');
    if (S && TV.GAMEUI[S.game] && TV.GAMEUI[S.game].after && S.phase === 'play') TV.GAMEUI[S.game].after({ S, ui: UI.game, t, prev: rects.size ? rects : null });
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
    if (e.target.closest('#sfxBtn')) { SFX.toggle(); SFX.play('deal'); return render(); }
    const lt = e.target.closest('[data-ltab]'); if (lt) { lobbyCat = lt.dataset.ltab; return render(); }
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
