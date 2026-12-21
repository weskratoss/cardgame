/* Tavolo Verde – interfaccia dei singoli giochi. Ogni gioco espone render(ctx), click(e, ctx) e, se serve, after(ctx). */
(function () {
  const { t, card, back } = TV;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fine = () => matchMedia('(pointer:fine)').matches;   // con il mouse basta un clic, al tocco due
  const G = {};
  const AVC = ['#e76f51', '#2a9d8f', '#d4a72c', '#8e7dbe', '#f4a261', '#4ea8de', '#d62828', '#43aa8b'];
  const tilt = c => { let h = 0; for (const ch of c) h = (h * 31 + ch.charCodeAt(0)) | 0; return ((Math.abs(h) % 13) - 6); };
  const meSeat = S => S.mySeat >= 0 ? S.mySeat : 0;
  const nm = (S, s) => esc(S.seats[s] ? S.seats[s].name : '?');
  const tName = (S, k) => S.teams ? `${nm(S, k)} & ${nm(S, k + 2)}` : nm(S, k);
  const cnt = x => typeof x === 'number' ? x : x.length;
  const others = S => { if (S.mySeat < 0) return [...Array(S.n).keys()]; const a = []; for (let k = 1; k < S.n; k++) a.push((S.mySeat + k) % S.n); return a; };
  const myHand = S => S.mySeat >= 0 && Array.isArray(S.g.hands[S.mySeat]) ? S.g.hands[S.mySeat] : [];
  function opps(S, info) {
    return `<div class="opps">${others(S).map(s => { const x = S.seats[s];
      const raw = x ? x.name.replace(/^🤖\s*/, '') : '?';
      const avatar = `<div class="av ${x && x.bot ? 'bot' : ''} ${x && !x.bot && !x.online ? 'off' : ''}" style="--ac:${AVC[s % 8]}">${x && x.bot ? '🤖' : esc((raw.trim()[0] || '?').toUpperCase())}</div>`;
      return `<div class="opp ${S.g.actors.includes(s) ? 'turn' : ''} ${S.teams ? (s % 2 ? 'tB' : 'tA') : ''}">${avatar}<div class="nm">${esc(raw)}</div>${info ? info(s) : ''}</div>`; }).join('')}</div>`;
  }
  const backs = (k, kind) => `<div class="mini">${Array.from({ length: Math.min(k, 7) }, () => back({ xs: true, kind })).join('')}</div><div class="tiny">${k} ${t('cards')}</div>`;
  function status(S, mine) {
    const g = S.g;
    if (g.state === 'handEnd' || g.state === 'matchEnd') return '<div class="status"></div>';
    if (g.state === 'trick') return '<div class="status">⏳</div>';
    const a = g.actors;
    if (S.mySeat >= 0 && a.includes(S.mySeat)) return `<div class="status me">${mine || t('yourTurn')}</div>`;
    return `<div class="status">${a.length === 1 ? t('turnOf', { n: nm(S, a[0]) }) : t('waitOthers')}</div>`;
  }
  function hand(cards, o = {}) {
    const n = cards.length, fan = n > 1 && n <= 12 && innerWidth >= 700, step = Math.min(4, 30 / Math.max(n - 1, 1));
    return `<div class="hand ${n > 9 ? 'wide' : ''}">${cards.map((c, i) => card(c, { sel: o.sel && o.sel.has(c), dim: o.dim && o.dim(c), play: true,
      attr: fan ? ` style="--rot:${((i - (n - 1) / 2) * step).toFixed(1)}deg"` : '' })).join('')}</div>`;
  }
  function banner(txt) { const d = document.createElement('div'); d.className = 'banner'; d.textContent = txt; document.body.appendChild(d); setTimeout(() => d.remove(), 1300); }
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
    if (u.dataset.ui === 'hideRes') ctx.ui.hideRes = ctx.ui.resKey;
    if (u.dataset.ui === 'showRes') ctx.ui.hideRes = null;
    if (u.dataset.ui === 'sort') ctx.ui.sort = ctx.ui.sort === 'rank' ? 'suit' : 'rank';
    ctx.rerender(); return true;
  }
  /* tavolo delle prese (io in basso) */
  function trick(S, table, win) {
    const n = S.n, me = meSeat(S);
    return `<div class="trick ${n === 2 ? 'two' : ''}">${[...Array(n).keys()].map(s => { const r = (s - me + n) % n, e = table.find(x => x.seat === s);
      return `<div class="p${r} ${win === s ? 'win' : ''}">${e ? card(e.card, { sm: true, attr: ` style="--tilt:${tilt(e.card)}deg"` }) : '<div class="card sm" style="visibility:hidden"></div>'}<div class="who">${nm(S, s)}</div></div>`; }).join('')}</div>`;
  }
  function trickClick(e, ctx, legal) {
    if (commonClick(e, ctx)) return;
    const el = e.target.closest('.hand [data-card]'); if (!el) return;
    const c = el.dataset.card, { S, ui } = ctx, myTurn = S.g.actors.includes(S.mySeat) && S.g.state === 'play';
    if (myTurn && (!legal || legal.includes(c))) { ui.sel = null; el.classList.add('sel'); ctx.move({ t: 'play', card: c }); return; }
    shake(el); ctx.toast(myTurn ? t('notLegal') : t('notTurn'));
  }
  const tapHint = () => '';
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  const scoreTable = (heads, rows) => `<table class="score"><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr class="${r.cls || ''}">${r.cells.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

  /* ---------------- BRISCOLA ---------------- */
  G.briscola = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g;
      let h = opps(S, s => backs(cnt(g.hands[s])));
      h += `<div class="center">${g.deckN ? `<div class="pilebox">${back({ sm: true })}<span>${t('deck')}: ${g.deckN}</span></div>` : ''}${trick(S, g.table, g.trickWin)}
            <div class="pilebox">${card(g.briscola, { sm: true, dim: !g.deckN })}<span>${t('trump')}</span></div></div>`;
      h += status(S) + hand(myHand(S), { sel: new Set([ui.sel]) }) + tapHint(S, ui);
      h += `<div class="info">${t('taken')}: ${tName(S, 0)} ${g.taken[0]} · ${tName(S, 1)} ${g.taken[1]}</div>`;
      if (g.state === 'matchEnd') {
        const r = g.result, w = r.winner;
        h += resultBox(ctx, endTitle(g), `<p style="font-size:1.2rem"><b>${w === null ? t('tie') : t('winner', { w: tName(S, w) })}</b></p>` +
          scoreTable(['', t('points')], [0, 1].map(k => ({ cls: w === k ? 'win-row' : '', cells: [tName(S, k), r.pts[k]] }))));
      }
      return h;
    },
    click: (e, ctx) => trickClick(e, ctx, null)
  };

  /* ---------------- TRESSETTE ---------------- */
  G.tressette = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, legal = g.legal || [];
      let h = opps(S, s => backs(cnt(g.hands[s])));
      h += `<div class="center">${g.deckN ? `<div class="pilebox">${back({ sm: true })}<span>${t('deck')}: ${g.deckN}</span></div>` : ''}${trick(S, g.table, g.trickWin)}</div>`;
      if (g.drawn && g.drawn.length) h += `<div class="info">${g.drawn.map(d => `${t('drew', { n: nm(S, d.seat) })} <b>${TV.cardLabel(d.card)}</b>`).join(' · ')}</div>`;
      const myTurn = g.actors.includes(S.mySeat);
      h += status(S) + hand(myHand(S), { sel: new Set([ui.sel]), dim: c => myTurn && !legal.includes(c) }) + tapHint(S, ui);
      h += `<div class="info">🎯 ${g.target} · ${tName(S, 0)} <b>${g.totals[0]}</b> – <b>${g.totals[1]}</b> ${tName(S, 1)}</div>`;
      if (isEnd(g)) {
        const r = g.result, w = r.winner;
        h += resultBox(ctx, endTitle(g), (w !== undefined ? `<p><b>${t('winner', { w: tName(S, w) })}</b></p>` : '') +
          scoreTable(['', t('thirds'), t('sr.hand'), t('total')], [0, 1].map(k => ({ cls: w === k ? 'win-row' : '', cells: [tName(S, k) + (r.lastTeam === k ? ' ⭐' : ''), r.thirds[k] + '/3', r.pts[k], r.totals[k]] })))
          + `<p class="tiny muted">⭐ ${t('lastPt')}</p>`);
      }
      return h;
    },
    click: (e, ctx) => trickClick(e, ctx, ctx.S.g.legal)
  };

  /* ---------------- SCOPA ---------------- */
  function scopaOptions(c, table) {
    const v = +c.slice(1), same = table.filter(x => +x.slice(1) === v);
    if (same.length) return same.map(x => [x]);
    const out = [], n = Math.min(table.length, 14);
    for (let m = 1; m < (1 << n); m++) { if ((m & (m - 1)) === 0) continue; let s = 0; const p = [];
      for (let i = 0; i < n; i++) if (m & (1 << i)) { s += +table[i].slice(1); p.push(table[i]); }
      if (s === v) out.push(p); }
    return out;
  }
  G.scopa = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g;
      let h = opps(S, s => backs(cnt(g.hands[s])));
      const hi = ui.choices && ui.hover != null ? ui.choices[ui.hover] : [];
      h += `<div class="center">${g.deckN ? `<div class="pilebox">${back({ sm: true })}<span>${t('deck')}: ${g.deckN}</span></div>` : ''}
            <div class="melds" style="max-width:560px">${g.table.map(c => card(c, { sm: true, extra: hi.includes(c) ? 'pick' : '', attr: ` style="--tilt:${tilt(c) / 2}deg"` })).join('') || `<span class="muted">${t('onTable')}</span>`}</div></div>`;
      if (g.last) h += `<div class="info">${nm(S, g.last.seat)}: <b>${TV.cardLabel(g.last.card)}</b>${g.last.take.length ? ' → ' + g.last.take.map(TV.cardLabel).join(' ') : ''}${g.last.scopa ? ' 🧹 ' + t('scopaBang') : ''}</div>`;
      if (ui.choices) h += `<div class="actions"><span class="tiny">${t('chooseTake')}</span>${ui.choices.map((o, i) => `<button type="button" class="sm sec" data-take="${i}">${o.map(TV.cardLabel).join(' + ')}</button>`).join('')}</div>`;
      h += status(S) + hand(myHand(S), { sel: new Set([ui.sel]) }) + tapHint(S, ui);
      h += `<div class="info">🎯 ${g.target} · ${tName(S, 0)} <b>${g.totals[0]}</b> – <b>${g.totals[1]}</b> ${tName(S, 1)} · 🧹 ${g.scope[0]}–${g.scope[1]} · 🪙 ${g.capD[0]}–${g.capD[1]} · 🂠 ${g.caps[0]}–${g.caps[1]}</div>`;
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
      const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat);
      const tk = e.target.closest('[data-take]');
      if (tk && ui.sel) { const take = ui.choices[+tk.dataset.take], c = ui.sel; ui.sel = null; ui.choices = null; return ctx.move({ t: 'play', card: c, take }); }
      const el = e.target.closest('.hand [data-card]'); if (!el) return;
      const c = el.dataset.card, opts = scopaOptions(c, g.table);
      if (!myTurn) { shake(el); return ctx.toast(t('notTurn')); }
      if (opts.length <= 1) { ui.sel = null; ui.choices = null; return ctx.move({ t: 'play', card: c, take: opts[0] || [] }); }
      ui.sel = ui.sel === c ? null : c; ui.choices = ui.sel && myTurn && opts.length > 1 ? opts : null; ui.hover = null; ctx.rerender();
    },
    after(ctx) {
      const { S, ui } = ctx, g = S.g;
      const n = g.last ? g.last.n + ':' + g.totals.join() : '';
      if (ui.lastN === undefined) { ui.lastN = n; return; }
      if (n !== ui.lastN) { ui.lastN = n; if (g.last && g.last.scopa) banner('🧹 ' + t('scopaBang')); }
      document.querySelectorAll('[data-take]').forEach(b => {
        b.addEventListener('mouseenter', () => { ui.hover = +b.dataset.take; document.querySelectorAll('.center .card').forEach(x => x.classList.toggle('pick', ui.choices[ui.hover].includes(x.dataset.card))); });
      });
    }
  };

  /* ---------------- HEARTS ---------------- */
  G.hearts = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, mine = myHand(S);
      ui.pass = ui.pass || new Set(); [...ui.pass].forEach(c => { if (!mine.includes(c)) ui.pass.delete(c); });
      let h = opps(S, s => backs(cnt(g.hands[s])) + `<div class="tiny">♥ ${g.pts[s]} · Σ ${g.totals[s]}</div>`);
      if (g.state === 'pass') {
        const done = S.mySeat >= 0 && g.passDone[S.mySeat];
        h += `<div class="center" style="flex-direction:column">${S.mySeat >= 0 ? `<b>${done ? t('passWait') : t('pass.' + g.dir, { n: nm(S, g.passTo) })}</b>` : ''}
              ${!done && S.mySeat >= 0 ? `<button type="button" class="hot" data-hpass ${ui.pass.size === 3 ? '' : 'disabled'}>➡ ${t('passBtn')} (${ui.pass.size}/3)</button>` : ''}</div>`;
        h += status(S, '') + hand(mine, { sel: ui.pass });
      } else {
        const legal = g.legal || [], myTurn = g.actors.includes(S.mySeat);
        h += `<div class="center">${g.stockN ? `<div class="pilebox">${back({ sm: true })}<span>${t('stockLeft', { k: g.stockN })}</span></div>` : ''}${trick(S, g.table, g.trickWin)}
              <div class="pilebox" style="font-size:1.6rem">${g.broken ? '💔' : '❤️'}<span class="tiny">${g.broken ? t('broken') : ''}</span></div></div>`;
        if (g.received && g.received.length) h += `<div class="info">${t('received')} <b>${g.received.map(TV.cardLabel).join(' ')}</b></div>`;
        if (g.drew && S.mySeat >= 0 && g.drew.includes(S.mySeat)) h += `<div class="info tiny">${t('duelInfo')}</div>`;
        h += status(S) + hand(mine, { sel: new Set([ui.sel]), dim: c => myTurn && !legal.includes(c) }) + tapHint(S, ui);
      }
      h += `<div class="info">🎯 ${g.target}${S.n === 2 ? ' · ' + t('duelInfo') : ''}</div>`;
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
      const legal = g.legal || [], el = e.target.closest('.hand [data-card]');
      trickClick(e, ctx, legal);
    }
  };
  TV.GAMEUI = G;
  TV._uiHelpers = { shake, esc, fine, meSeat, nm, tName, cnt, opps, backs, status, hand, banner, resultBox, isEnd, endTitle, commonClick, scoreTable, myHand };
})();
