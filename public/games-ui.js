/* Tavolo Verde – interfaccia dei singoli giochi. Ogni gioco espone render(ctx), click(e, ctx) e, se serve, after(ctx). */
(function () {
  const { t, card, back } = TV;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fine = () => matchMedia('(pointer:fine)').matches;
  const G = {};
  const AVC = ['#e76f51', '#2a9d8f', '#d4a72c', '#8e7dbe', '#f4a261', '#4ea8de', '#d62828', '#43aa8b'];
  const tilt = c => { let h = 0; for (const ch of c) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((Math.abs(h) % 13) - 6); };
  const meSeat = S => S.mySeat >= 0 ? S.mySeat : 0;
  const nm = (S, s) => esc(S.seats[s] ? S.seats[s].name : '?');
  const tName = (S, k) => S.teams ? `${nm(S, k)} & ${nm(S, k + 2)}` : nm(S, k);
  const youOr = (S, s) => s === S.mySeat ? t('you2') : nm(S, s);
  const cnt = x => typeof x === 'number' ? x : x.length;
  const others = S => { if (S.mySeat < 0) return [...Array(S.n).keys()]; const a = []; for (let k = 1; k < S.n; k++) a.push((S.mySeat + k) % S.n); return a; };
  const myHand = S => S.mySeat >= 0 && Array.isArray(S.g.hands[S.mySeat]) ? S.g.hands[S.mySeat] : [];
  function opps(S, info) {
    return `<div class="opps">${others(S).map(s => { const x = S.seats[s];
      const raw = x ? x.name.replace(/^🤖\s*/, '') : '?';
      const avatar = `<div class="av ${x && x.bot ? 'bot' : ''} ${x && !x.bot && !x.online ? 'off' : ''}" style="--ac:${AVC[s % 8]}">${x && x.bot ? '🤖' : esc((raw.trim()[0] || '?').toUpperCase())}</div>`;
      return `<div class="opp ${S.g.actors.includes(s) ? 'turn' : ''} ${S.teams ? (s % 2 ? 'tB' : 'tA') : ''}" data-os="${s}">${avatar}<div class="nm">${esc(raw)}</div>${info ? info(s) : ''}</div>`; }).join('')}</div>`;
  }
  const backs = (k, kind) => `<div class="mini">${Array.from({ length: Math.min(k, 7) }, () => back({ xs: true, kind })).join('')}</div><div class="tiny">${k} ${t('cards')}</div>`;
  function status(S, mine) {
    const g = S.g;
    if (g.state === 'handEnd' || g.state === 'matchEnd') return '<div class="status"></div>';
    if (g.state === 'trick' || g.state === 'show') return `<div class="status">${mine && g.state === 'show' ? mine : '⏳'}</div>`;
    const a = g.actors;
    if (S.mySeat >= 0 && a.includes(S.mySeat)) return `<div class="status me">${mine || t('yourTurn')}</div>`;
    return `<div class="status">${a.length === 1 ? t('turnOf', { n: nm(S, a[0]) }) : t('waitOthers')}</div>`;
  }
  function hand(cards, o = {}) {
    const n = cards.length, fan = n > 1 && n <= 12 && innerWidth >= 700, step = Math.min(4, 30 / Math.max(n - 1, 1));
    return `<div class="hand ${n > 9 ? 'wide' : ''}">${cards.map((c, i) => card(c, { sel: o.sel && o.sel.has(c), dim: o.dim && o.dim(c), play: true,
      extra: o.gap && i && o.gap(cards[i - 1], c) ? 'sgap' : '',
      attr: fan ? ` style="--rot:${((i - (n - 1) / 2) * step).toFixed(1)}deg"` : '' })).join('')}</div>`;
  }
  function banner(txt) { const d = document.createElement('div'); d.className = 'banner'; d.textContent = txt; document.body.appendChild(d); setTimeout(() => d.remove(), 1600); }
  function resultBox(ctx, title, body) {
    const { S, ui } = ctx, g = S.g;
    const key = g.state + ':' + JSON.stringify(g.result);
    const label = g.state === 'matchEnd' ? '🔄 ' + t('newGame') : '▶ ' + t('continue');
    const canNext = S.mySeat >= 0 || ctx.host;
    ui.resKey = key;
    if (ui.hideRes === key) return `<div class="actions">${canNext ? `<button type="button" class="hot" data-act="next">${label}</button>` : ''}<button type="button" class="sec" data-ui="showRes">📊</button></div>`;
    return `<div class="overlay"><div class="panel"><h2 style="margin-top:0">${title}</h2>${body}
      <div class="actions">${canNext ? `<button type="button" class="hot" data-act="next">${label}</button>` : ''}<button type="button" class="sec" data-ui="hideRes">👁 ${t('close')}</button></div></div></div>`;
  }
  const isEnd = g => g.state === 'handEnd' || g.state === 'matchEnd';
  const endTitle = g => g.state === 'matchEnd' ? '🏁 ' + t('gameOver') : '📋 ' + t('handOver');
  function commonClick(e, ctx) {
    const u = e.target.closest('[data-ui]'); if (!u) return false;
    const k = u.dataset.ui;
    if (k === 'stay') return true;   // clic dentro un pannello: non chiude nulla
    if (k === 'hideRes') ctx.ui.hideRes = ctx.ui.resKey;
    if (k === 'showRes') ctx.ui.hideRes = null;
    if (k === 'sort') ctx.ui.sort = ctx.ui.sort === 'rank' ? 'suit' : 'rank';
    if (k === 'hist') ctx.ui.hist = true;
    if (k === 'hideHist') ctx.ui.hist = false;
    ctx.rerender(); return true;
  }

  /* ---------- le mie prese, in ordine ---------- */
  const histBtn = g => g.hist ? `<button type="button" class="chip histbtn" data-ui="hist">📚 ${t('myCaps')} <b>${g.hist.length}</b></button>` : '';
  function histOverlay(ctx) {
    const { S, ui } = ctx, g = S.g; if (!ui.hist || !g.hist) { ui.histSeen = false; return ''; }
    const still = ui.histSeen ? 'still' : ''; ui.histSeen = true;   // niente animazione a ogni aggiornamento
    const body = g.hist.length ? g.hist.map((cs, i) => `<div class="hrow"><span class="hn">${i + 1}</span><div class="hcards">${cs.map(c => card(c, { xs: true })).join('')}</div></div>`).join('')
      : `<p class="muted">${t('capsEmpty')}</p>`;
    return `<div class="overlay ${still}" data-ui="hideHist"><div class="panel histpanel" data-ui="stay"><h3 style="margin-top:0">📚 ${t('myCaps')}${S.teams ? ' · ' + tName(S, S.mySeat % 2) : ''}</h3>
      <div class="hlist">${body}</div><div class="actions"><button type="button" class="sec" data-ui="hideHist">${t('close')}</button></div></div></div>`;
  }

  /* ---------- animazioni: carte che volano verso chi prende / arrivano da chi gioca ---------- */
  function seatRect(S, s) {
    const el = s === S.mySeat ? document.querySelector('.stage .hand') : document.querySelector(`.stage .opp[data-os="${s}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return s === S.mySeat ? { left: r.left + r.width / 2 - 20, top: r.top + 10, width: 40, height: 40 } : r;
  }
  function ghost(c, from, to, o = {}) {
    if (!from || !to) return;
    const d = document.createElement('div'); d.className = 'flyer';
    d.innerHTML = c ? card(c) : back(); const el = d.firstElementChild; el.style.setProperty('--w', from.width + 'px');
    d.style.left = from.left + 'px'; d.style.top = from.top + 'px';
    document.body.appendChild(d);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2), dy = to.top + to.height / 2 - (from.top + from.height / 2);
    const a = d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { offset: .2, transform: 'translate(0,-8px) scale(1.06)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) scale(${o.scale ?? .42}) rotate(${o.rot ?? 0}deg)`, opacity: o.fade ?? .2 }],
      { duration: o.dur || 850, delay: o.delay || 0, easing: 'cubic-bezier(.5,0,.25,1)', fill: 'both' });
    a.onfinish = () => { d.remove(); if (o.done) o.done(); };
  }
  function arriveFrom(el, from, delay) {   // una carta appena comparsa arriva dal punto "from"
    if (!el || !from) return;
    const r = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2);
    el.classList.remove('fresh');
    el.animate([{ translate: `${dx}px ${dy}px`, scale: .55, opacity: .25 }, { translate: '0 0', scale: 1, opacity: 1 }],
      { duration: 620, delay: delay || 0, easing: 'cubic-bezier(.2,.8,.25,1)', fill: 'backwards' });
  }
  /* carte giocate sul tavolo delle prese: arrivano dalla mano o dall'avversario */
  function trickArrivals(ctx) {
    const { S, prev } = ctx; if (!prev) return;
    for (const e of S.g.table || []) {
      const el = document.querySelector(`.stage .trick [data-card="${e.card}"]`);
      if (!el || prev.has('t:' + e.card)) continue;
      arriveFrom(el, prev.get('h:' + e.card) || seatRect(S, e.seat));
    }
  }
  /* la presa vola verso chi l'ha vinta */
  function trickFly(ctx) {
    const { S, ui, prev } = ctx, L = S.g.last;
    const key = L ? L.n + ':' + L.cards.map(e => e.card).join() : '';
    if (ui.flyKey === undefined) { ui.flyKey = key; return false; }
    if (key === ui.flyKey) return false;
    ui.flyKey = key;
    if (!L || !prev) return false;
    const to = seatRect(S, L.winner); let any = false;
    L.cards.forEach((e, i) => { const r = prev.get('t:' + e.card); if (r) { any = true; ghost(e.card, r, to, { delay: i * 90, dur: 900 }); } });
    return any;
  }

  /* tavolo delle prese (io in basso) */
  function trick(S, table, win) {
    const n = S.n, me = meSeat(S);
    return `<div class="trick ${n === 2 ? 'two' : ''}">${[...Array(n).keys()].map(s => { const r = (s - me + n) % n, e = table.find(x => x.seat === s);
      return `<div class="p${r} ${win === s ? 'win' : ''}">${e ? card(e.card, { sm: true, attr: ` style="--tilt:${tilt(e.card)}deg"` }) : '<div class="card sm" style="visibility:hidden"></div>'}<div class="who">${nm(S, s)}</div></div>`; }).join('')}
      ${win != null ? `<div class="takes">🏆 ${t('takesN', { n: youOr(S, win) })}</div>` : ''}</div>`;
  }
  /* doppio tocco: il primo seleziona la carta, il secondo (o il pulsante Gioca) la manda sul tavolo */
  function playBar(S, ui, myTurn) {
    if (!ui.sel || !myHand(S).includes(ui.sel)) return '';
    return `<div class="actions playbar">${myTurn ? `<button type="button" class="hot" data-playsel>▶ ${t('playBtn')} ${TV.cardLabel(ui.sel)}</button>` : ''}<button type="button" class="ghost sm" data-unsel>✕</button></div>`;
  }
  function selHint(S, ui, myTurn) { return myTurn && ui.sel && myHand(S).includes(ui.sel) ? t('tapAgain') : ''; }
  function trickClick(e, ctx, legal) {
    if (commonClick(e, ctx)) return;
    const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
    if (e.target.closest('[data-unsel]')) { ui.sel = null; return ctx.rerender(); }
    let c = null, el = null;
    if (e.target.closest('[data-playsel]')) c = ui.sel;
    else { el = e.target.closest('.hand [data-card]'); if (!el) return; c = el.dataset.card; }
    if (!c) return;
    if (myTurn && legal && !legal.includes(c)) { if (el) shake(el); ctx.toast(t('notLegal')); return; }
    if (ui.sel !== c) { ui.sel = c; return ctx.rerender(); }           // 1° tocco: seleziona
    if (!myTurn) { if (el) shake(el); ctx.toast(t('notTurn')); return; }
    ui.sel = null; ctx.move({ t: 'play', card: c });                    // 2° tocco: gioca
  }
  function keepSel(S, ui) { if (ui.sel && !myHand(S).includes(ui.sel)) ui.sel = null; }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  const scoreTable = (heads, rows) => `<table class="score"><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr class="${r.cls || ''}">${r.cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const scoreBar = (S, vals, extra) => `<div class="scorebar">${vals.map((v, k) => `<span class="sc ${S.teams ? (k ? 'tB' : 'tA') : ''} ${S.mySeat >= 0 && (S.teams ? S.mySeat % 2 : S.mySeat) === k ? 'me' : ''}"><small>${S.teams ? tName(S, k) : youOr(S, k)}</small><b>${v}</b></span>`).join('')}${extra || ''}</div>`;

  /* ---------------- BRISCOLA ---------------- */
  function brDeck(g) {
    if (g.deckN > 1) return `<div class="pilebox deckpile"><div class="dstack">${card(g.briscola, { sm: true, extra: 'trumpc' })}${back({ sm: true })}</div><span>${t('deck')}: ${g.deckN} · ${t('trump')}</span></div>`;
    if (g.deckN === 1) return `<div class="pilebox deckpile"><div class="dstack only">${card(g.briscola, { sm: true, extra: 'trumpc' })}</div><span>${t('lastCardTrump')}</span></div>`;
    return `<div class="pilebox"><div class="trumpsuit">${TV.SUIT_SVG[g.briscola[0]]}</div><span>${t('trump')}: ${TV.cardLabel(g.briscola)}</span></div>`;
  }
  G.briscola = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      keepSel(S, ui);
      let h = opps(S, s => backs(cnt(g.hands[s])));
      h += `<div class="center">${brDeck(g)}${trick(S, g.table, g.trickWin)}</div>`;
      h += status(S, selHint(S, ui, myTurn)) + hand(myHand(S), { sel: new Set([ui.sel]) }) + playBar(S, ui, myTurn);
      h += scoreBar(S, [0, 1].map(k => g.pts[k]), histBtn(g));
      h += histOverlay(ctx);
      if (g.state === 'matchEnd') {
        const r = g.result, w = r.winner;
        h += resultBox(ctx, endTitle(g), `<p style="font-size:1.2rem"><b>${w === null ? t('tie') : t('winner', { w: tName(S, w) })}</b></p>` +
          scoreTable(['', t('points')], [0, 1].map(k => ({ cls: w === k ? 'win-row' : '', cells: [tName(S, k), r.pts[k]] }))));
      }
      return h;
    },
    click: (e, ctx) => trickClick(e, ctx, null),
    after(ctx) { trickFly(ctx); trickArrivals(ctx); }
  };

  /* ---------------- TRESSETTE ---------------- */
  const TS_SUIT = 'DCSB', TS_RANK = { 3: 10, 2: 9, 1: 8, 10: 7, 9: 6, 8: 5, 7: 4, 6: 3, 5: 2, 4: 1 };
  const tsSort = h => h.slice().sort((a, b) => TS_SUIT.indexOf(a[0]) - TS_SUIT.indexOf(b[0]) || TS_RANK[+b.slice(1)] - TS_RANK[+a.slice(1)]);
  const accLabel = a => t('acc.' + a.k + '.' + (a.s || a.v));
  G.tressette = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, legal = g.legal || [], myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      keepSel(S, ui);
      let h = opps(S, s => backs(cnt(g.hands[s])));
      const drawn = g.drawn && g.drawn.length ? `<div class="pilebox drawnbox"><div class="dcards">${g.drawn.map(d => `<div class="dc">${card(d.card, { xs: true })}<small>${youOr(S, d.seat)}</small></div>`).join('')}</div><span>${t('drawnBox')}</span></div>` : '';
      h += `<div class="center">${g.deckN ? `<div class="pilebox deckpile">${back({ sm: true })}<span>${t('deck')}: ${g.deckN}</span></div>` : ''}${trick(S, g.table, g.trickWin)}${drawn}</div>`;
      if (g.bg && g.acc && g.acc.length) h += `<div class="info accline">🎺 ${t('bg')}: ${g.acc.map(a => `<b>${youOr(S, a.seat)}</b> ${accLabel(a)} (+${a.pts})`).join(' · ')}</div>`;
      h += status(S, selHint(S, ui, myTurn)) + hand(tsSort(myHand(S)), { sel: new Set([ui.sel]), dim: c => myTurn && !legal.includes(c), gap: (a, b) => a[0] !== b[0] }) + playBar(S, ui, myTurn);
      h += scoreBar(S, [0, 1].map(k => g.totals[k]), `<span class="sc tgt"><small>🎯</small><b>${g.target}</b></span>` + histBtn(g));
      h += histOverlay(ctx);
      if (isEnd(g)) {
        const r = g.result, w = r.winner;
        const heads = ['', t('thirds')].concat(g.bg ? [t('bg')] : []).concat([t('sr.hand'), t('total')]);
        h += resultBox(ctx, endTitle(g), (w !== undefined ? `<p><b>${t('winner', { w: tName(S, w) })}</b></p>` : '') +
          scoreTable(heads, [0, 1].map(k => ({ cls: w === k ? 'win-row' : '', cells: [tName(S, k) + (r.lastTeam === k ? ' ⭐' : ''), r.thirds[k] + '/3'].concat(g.bg ? ['+' + ((r.acc || [0, 0])[k])] : []).concat([r.pts[k], r.totals[k]]) })))
          + `<p class="tiny muted">⭐ ${t('lastPt')}</p>`);
      }
      return h;
    },
    click: (e, ctx) => trickClick(e, ctx, ctx.S.g.legal),
    after(ctx) {
      const { S, ui, prev } = ctx, g = S.g;
      const flew = trickFly(ctx); trickArrivals(ctx);
      const key = g.drawn && g.drawn.length ? g.drawn.map(d => d.card).join() : '';
      if (ui.drawKey === undefined) { ui.drawKey = key; return; }
      if (key === ui.drawKey) return; ui.drawKey = key;
      if (!key || !prev) return;
      const deck = prev.get('deck') || (document.querySelector('.stage .deckpile') || {}).getBoundingClientRect?.();
      g.drawn.forEach((d, i) => {
        const delay = (flew ? 950 : 150) + i * 380;
        if (d.seat === S.mySeat) {
          const el = document.querySelector(`.stage .hand [data-card="${d.card}"]`);
          if (el) { el.style.opacity = '0'; el.classList.remove('fresh'); ghost(d.card, deck, el.getBoundingClientRect(), { delay, dur: 750, scale: 1, fade: 1, done: () => { el.style.opacity = ''; } }); }
        } else ghost(d.card, deck, seatRect(S, d.seat), { delay, dur: 750, scale: .5 });
      });
    }
  };

  /* ---------------- SCOPA ---------------- */
  function scopaOptions(c, table) {
    const v = +c.slice(1), same = table.filter(x => +x.slice(1) === v);
    if (same.length) return same.map(x => [x]);
    const out = [], n = Math.min(table.length, 14);
    for (let m = 1; m < (1 << n); m++) { if ((m & (m - 1)) === 0) continue; let s = 0; const p = [];
      for (let i = 0; i < n; i++) if (m & (1 << i)) { s += +table[i].slice(1); p.push(table[i]); }
      if (s === v) out.push(p); }
    return out.sort((a, b) => (b.includes('D7') - a.includes('D7')) || (b.filter(x => x[0] === 'D').length - a.filter(x => x[0] === 'D').length) || (b.length - a.length));
  }
  const keyOf = a => a.slice().sort().join(',');
  G.scopa = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      keepSel(S, ui);
      const opts = ui.sel ? scopaOptions(ui.sel, g.table) : [];
      const can = new Set(opts.flat()), take = ui.take || new Set();
      const sh = g.show;
      let h = opps(S, s => backs(cnt(g.hands[s])));
      const tableCards = g.table.map(c => card(c, { sm: true, extra: ['tc', sh && sh.take.includes(c) ? 'taking' : '', !sh && take.has(c) ? 'pick' : '', !sh && can.has(c) && !take.has(c) ? 'cantake' : ''].join(' '),
        attr: ` style="--tilt:${tilt(c) / 2}deg"` })).join('');
      const slot = sh ? `<div class="playslot">${card(sh.card, { sm: true, extra: 'played' })}<small>${youOr(S, sh.seat)}</small></div>` : '';
      h += `<div class="center">${g.deckN ? `<div class="pilebox deckpile">${back({ sm: true })}<span>${t('deck')}: ${g.deckN}</span></div>` : ''}${slot}
            <div class="melds tablecards" style="max-width:560px">${tableCards || `<span class="muted">${t('onTable')}</span>`}</div></div>`;
      let msg = '';
      if (sh) msg = `<div class="info showline">✋ <b>${youOr(S, sh.seat)}</b> ${t('playsTakes', { c: TV.cardLabel(sh.card), x: sh.take.map(TV.cardLabel).join(' + ') })}</div>`;
      else if (g.last) msg = `<div class="info">${nm(S, g.last.seat)}: <b>${TV.cardLabel(g.last.card)}</b>${g.last.take.length ? ' → ' + g.last.take.map(TV.cardLabel).join(' ') : ''}${g.last.scopa ? ' 🧹 ' + t('scopaBang') : ''}</div>`;
      h += msg;
      if (ui.sel && opts.length > 1 && !sh) h += `<div class="actions sugg"><span class="tiny">💡 ${t('suggest')}</span>${opts.map((o, i) => `<button type="button" class="chip ${keyOf(o) === keyOf([...take]) ? 'on' : ''}" data-take="${i}">${o.map(TV.cardLabel).join(' + ')}</button>`).join('')}</div>`;
      let hint = '';
      if (myTurn && ui.sel) hint = !opts.length ? t('noTake') : opts.length === 1 ? t('willTake', { x: opts[0].map(TV.cardLabel).join(' + ') }) : t('pickTable');
      h += status(S, hint) + hand(myHand(S), { sel: new Set([ui.sel]) }) + playBar(S, ui, myTurn);
      h += scoreBar(S, [0, 1].map(k => g.totals[k]), `<span class="sc tgt"><small>🎯</small><b>${g.target}</b></span>` + histBtn(g));
      h += `<div class="info tiny">🧹 ${g.scope[0]}–${g.scope[1]} · 🪙 ${g.capD[0]}–${g.capD[1]} · 🂠 ${g.caps[0]}–${g.caps[1]}</div>`;
      h += histOverlay(ctx);
      if (isEnd(g)) {
        const r = g.result, wk = k => r.w[k] === 0 ? ' ✔' : '', wk1 = k => r.w[k] === 1 ? ' ✔' : '';
        h += resultBox(ctx, endTitle(g), (r.winner !== undefined ? `<p><b>${t('winner', { w: tName(S, r.winner) })}</b></p>` : '') + scoreTable(['', tName(S, 0), tName(S, 1)], [
          { cells: [t('sr.cards'), r.cards[0] + wk('cards'), r.cards[1] + wk1('cards')] }, { cells: [t('sr.denari'), r.denari[0] + wk('denari'), r.denari[1] + wk1('denari')] },
          { cells: [t('sr.sette'), r.sette === 0 ? '✔' : '', r.sette === 1 ? '✔' : ''] }, { cells: [t('sr.prim'), r.prim[0] + wk('prim'), r.prim[1] + wk1('prim')] },
          { cells: [t('sr.scope'), r.scope[0], r.scope[1]] }, { cls: 'win-row', cells: [t('sr.hand'), r.pts[0], r.pts[1]] }, { cells: [t('total'), r.totals[0], r.totals[1]] }]));
      }
      return h;
    },
    click(e, ctx) {
      if (commonClick(e, ctx)) return;
      const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      if (e.target.closest('[data-unsel]')) { ui.sel = null; ui.take = null; return ctx.rerender(); }
      const opts = ui.sel ? scopaOptions(ui.sel, g.table) : [];
      const play = () => {
        if (!myTurn) return ctx.toast(t('notTurn'));
        const take = [...(ui.take || [])];
        let chosen = [];
        if (opts.length) { chosen = opts.find(o => keyOf(o) === keyOf(take)); if (!chosen) return ctx.toast(t('badTake', { v: +ui.sel.slice(1) })); }
        const c = ui.sel; ui.sel = null; ui.take = null; ctx.move({ t: 'play', card: c, take: chosen });
      };
      const tk = e.target.closest('[data-take]');
      if (tk && ui.sel) { ui.take = new Set(opts[+tk.dataset.take] || []); return ctx.rerender(); }
      if (e.target.closest('[data-playsel]')) return play();
      const tc = e.target.closest('.tablecards [data-card]');
      if (tc) {
        if (g.state !== 'play') return;
        if (!ui.sel) { shake(tc); return ctx.toast(t('pickHandFirst')); }
        const c = tc.dataset.card;
        if (!opts.some(o => o.includes(c))) { shake(tc); return ctx.toast(t('cantTakeThis')); }
        ui.take = ui.take || new Set();
        if (ui.take.has(c)) ui.take.delete(c);
        else {   // se la carta è un "uguale" la presa è solo quella; altrimenti si somma
          const single = opts.find(o => o.length === 1 && o[0] === c);
          if (single) ui.take = new Set([c]); else { [...ui.take].forEach(x => { if (!opts.some(o => o.includes(x) && o.includes(c))) ui.take.delete(x); }); ui.take.add(c); }
        }
        return ctx.rerender();
      }
      const el = e.target.closest('.hand [data-card]'); if (!el) return;
      const c = el.dataset.card;
      if (ui.sel === c) return myTurn ? play() : (shake(el), ctx.toast(t('notTurn')));
      ui.sel = c; const o = scopaOptions(c, g.table); ui.take = new Set(o[0] || []);
      ctx.rerender();
    },
    after(ctx) {
      const { S, ui, prev } = ctx, g = S.g;
      const showKey = g.show ? 's' + g.show.n : '', lastKey = g.last ? 'l' + g.last.n + ':' + g.totals.join() : '';
      if (ui.lastN === undefined) { ui.lastN = lastKey; ui.showN = showKey; return; }
      if (showKey && showKey !== ui.showN) {   // un giocatore cala la carta che prende
        const el = document.querySelector('.stage .playslot .card');
        arriveFrom(el, (prev && prev.get('h:' + g.show.card)) || seatRect(S, g.show.seat));
      }
      ui.showN = showKey;
      if (lastKey !== ui.lastN) {
        ui.lastN = lastKey; const L = g.last;
        if (L && prev) {
          if (L.take.length) {   // la presa vola verso chi l'ha fatta
            const to = seatRect(S, L.seat);
            [L.card, ...L.take].forEach((c, i) => ghost(c, prev.get('p:' + c) || prev.get('t:' + c), to, { delay: i * 90, dur: 900 }));
            if (L.rest) L.rest.cards.forEach((c, i) => ghost(c, prev.get('t:' + c), to, { delay: 500 + i * 60, dur: 900 }));
          } else {
            const el = document.querySelector(`.stage .tablecards [data-card="${L.card}"]`);
            if (el && !(prev.has('t:' + L.card))) arriveFrom(el, prev.get('h:' + L.card) || seatRect(S, L.seat));
          }
        }
        if (L && L.scopa) banner('🧹 ' + t('scopaBang'));
      }
    }
  };

  /* ---------------- HEARTS ---------------- */
  G.hearts = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, mine = myHand(S);
      ui.pass = ui.pass || new Set(); [...ui.pass].forEach(c => { if (!mine.includes(c)) ui.pass.delete(c); });
      keepSel(S, ui);
      let h = opps(S, s => backs(cnt(g.hands[s])) + `<div class="tiny">♥ ${g.pts[s]} · Σ ${g.totals[s]}</div>`);
      if (g.state === 'pass') {
        const done = S.mySeat >= 0 && g.passDone[S.mySeat];
        h += `<div class="center" style="flex-direction:column">${S.mySeat >= 0 ? `<b>${done ? t('passWait') : t('pass.' + g.dir, { n: nm(S, g.passTo) })}</b>` : ''}
              ${!done && S.mySeat >= 0 ? `<button type="button" class="hot" data-hpass ${ui.pass.size === 3 ? '' : 'disabled'}>➡ ${t('passBtn')} (${ui.pass.size}/3)</button>` : ''}</div>`;
        h += status(S, '') + hand(mine, { sel: ui.pass });
      } else {
        const legal = g.legal || [], myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
        h += `<div class="center">${g.stockN ? `<div class="pilebox deckpile">${back({ sm: true })}<span>${t('stockLeft', { k: g.stockN })}</span></div>` : ''}${trick(S, g.table, g.trickWin)}
              <div class="pilebox" style="font-size:1.6rem">${g.broken ? '💔' : '❤️'}<span class="tiny">${g.broken ? t('broken') : ''}</span></div></div>`;
        if (g.received && g.received.length) h += `<div class="info">${t('received')} <b>${g.received.map(TV.cardLabel).join(' ')}</b></div>`;
        h += status(S, selHint(S, ui, myTurn)) + hand(mine, { sel: new Set([ui.sel]), dim: c => myTurn && !legal.includes(c) }) + playBar(S, ui, myTurn);
      }
      h += `<div class="info">🎯 ${g.target}${S.n === 2 ? ' · ' + t('duelInfo') : ''} ${S.mySeat >= 0 && g.hist ? histBtn(g) : ''}</div>`;
      h += histOverlay(ctx);
      if (isEnd(g)) {
        const r = g.result, min = Math.min(...r.totals);
        h += resultBox(ctx, endTitle(g), (r.moon >= 0 ? `<p>🌙 <b>${nm(S, r.moon)}</b></p>` : '') + (g.state === 'matchEnd' ? `<p><b>${t('winner', { w: r.winners.map(s => nm(S, s)).join(' & ') })}</b></p>` : '') +
          scoreTable(['', '+', t('total')], [...Array(S.n).keys()].map(s => ({ cls: g.state === 'matchEnd' && r.totals[s] === min ? 'win-row' : '', cells: [nm(S, s), r.add[s], r.totals[s]] }))));
      }
      return h;
    },
    click(e, ctx) {
      if (commonClick(e, ctx)) return;
      const { S, ui } = ctx, g = S.g;
      if (e.target.closest('[data-hpass]')) { const cards = [...ui.pass]; ui.pass = new Set(); return ctx.move({ t: 'pass', cards }); }
      if (g.state === 'pass') {
        const el = e.target.closest('.hand [data-card]'); if (!el || g.passDone[S.mySeat]) return;
        const c = el.dataset.card; if (ui.pass.has(c)) ui.pass.delete(c); else if (ui.pass.size < 3) ui.pass.add(c);
        return ctx.rerender();
      }
      trickClick(e, ctx, g.legal || []);
    },
    after(ctx) { trickFly(ctx); trickArrivals(ctx); }
  };
  TV.GAMEUI = G;
  TV._uiHelpers = { shake, esc, fine, meSeat, nm, tName, cnt, opps, backs, status, hand, banner, resultBox, isEnd, endTitle, commonClick, scoreTable, myHand, ghost, seatRect, arriveFrom };
})();
