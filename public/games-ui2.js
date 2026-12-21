/* Tavolo Verde – interfaccia: UNO!, Scala 40, Burraco, Lost Cities */
(function () {
  const { t, card, back } = TV, G = TV.GAMEUI;
  const { shake, esc, fine, nm, tName, cnt, opps, backs, status, hand, banner, resultBox, isEnd, endTitle, commonClick, scoreTable, myHand } = TV._uiHelpers;
  const COLHEX = { r: '#e53935', y: '#f9c80e', g: '#2e9e4f', b: '#1e6fd9' };

  /* ---------------- UNO! ---------------- */
  const U = c => { const [, col, v] = c.split(':'); return { col, v }; };
  const UORD = 'rygbk', VORD = '0123456789srdwf';
  G.uno = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, me = S.mySeat;
      const mine = myHand(S).slice().sort((a, b) => UORD.indexOf(U(a).col) - UORD.indexOf(U(b).col) || VORD.indexOf(U(a).v) - VORD.indexOf(U(b).v));
      const playable = new Set(g.playable || []), myTurn = g.actors.includes(me);
      let h = opps(S, s => backs(cnt(g.hands[s]), 'uno') + `<div class="tiny">Σ ${g.totals[s]}${cnt(g.hands[s]) === 1 && g.safe[s] ? ' 📣' : ''}</div>`);
      h += `<div class="center"><div class="pilebox" ${myTurn && !g.drawnCard ? 'data-udraw style="cursor:pointer"' : ''}>${back({ kind: 'uno' })}<span>${t('deck')}: ${g.pileN}</span></div>
            <div class="pilebox">${card(g.top)}<span><span class="unocolor" style="background:${COLHEX[g.color]}"></span> ${t('col.' + g.color)}</span></div>
            <div class="pilebox" style="font-size:2rem">${g.dir === 1 ? '↻' : '↺'}</div></div>`;
      const la = g.lastAct;
      if (la) {
        let txt = la.kind === 'play' ? `${t('playedBy', { n: nm(S, la.seat) })} <b>${TV.cardLabel(la.card)}</b>` : la.kind === 'draw' ? t('drewCard', { n: nm(S, la.seat) }) : t('passed', { n: nm(S, la.seat) });
        if (la.effect === 'rev') txt += ' · ' + t('eff.rev');
        else if (la.effect) txt += ' · ' + t('eff.' + la.effect, { n: nm(S, la.victim) });
        h += `<div class="info">${txt}</div>`;
      }
      const btns = [];
      if (myTurn && !g.drawnCard) btns.push(`<button type="button" class="sec" data-udraw>🂠 ${t('draw')}</button>`);
      if (myTurn && g.drawnCard) btns.push(`<button type="button" class="sec" data-upass>⏭ ${t('pass')}</button>`);
      const unoNow = g.vuln === me && me >= 0;
      if (me >= 0 && mine.length <= 2 && !g.safe[me] && (myTurn || unoNow)) btns.push(`<button type="button" class="hot unobtn ${unoNow ? 'urgent' : ''}" data-uuno ${unoNow ? `style="--ut:${g.vulnLeft || 0}ms"` : ''}>📣 ${t('unoBtn')}</button>`);
      if (g.vuln !== null && g.vuln !== me && me >= 0) btns.push(`<button type="button" class="hot" data-ucatch>🫵 ${t('catchBtn', { n: nm(S, g.vuln) })}</button>`);
      if (unoNow) h += `<div class="info unowarn">⚠️ ${t('unoHint')}</div>`;
      else if (myTurn && mine.length === 2 && !g.safe[me]) h += `<div class="info unowarn soft">📣 ${t('unoTwo')}</div>`;
      h += status(S, g.drawnCard ? t('drawnPlay') : '') + hand(mine, { sel: new Set([ui.sel]), dim: c => myTurn && !playable.has(c) });
      if (btns.length) h += `<div class="actions">${btns.join('')}</div>`;
      h += `<div class="info">🎯 ${g.target ? g.target : t('single')}</div>`;
      if (ui.wild) h += `<div class="overlay"><div class="panel"><h3 style="margin-top:0">${t('chooseColor')}</h3><div class="cpick">${'rygb'.split('').map(c =>
        `<button type="button" data-ucol="${c}" style="background:${COLHEX[c]};box-shadow:0 3px 0 #0005">${t('col.' + c)}</button>`).join('')}</div>
        <div class="actions"><button type="button" class="sec" data-ucol="">${t('clear')}</button></div></div></div>`;
      if (isEnd(g)) {
        const r = g.result;
        h += resultBox(ctx, endTitle(g), `<p><b>${t('winner', { w: nm(S, r.winner) })}</b> (+${r.pts})</p>` +
          scoreTable(['', t('cards'), t('total')], [...Array(S.n).keys()].map(s => ({ cls: s === r.winner ? 'win-row' : '', cells: [nm(S, s), r.hands[s].map(TV.cardLabel).join(' ') || '—', r.totals[s]] }))));
      }
      return h;
    },
    click(e, ctx) {
      if (commonClick(e, ctx)) return;
      const { S, ui } = ctx, g = S.g;
      if (e.target.closest('[data-udraw]')) return ctx.move({ t: 'draw' });
      if (e.target.closest('[data-upass]')) return ctx.move({ t: 'pass' });
      if (e.target.closest('[data-uuno]')) return ctx.move({ t: 'uno' });
      if (e.target.closest('[data-ucatch]')) return ctx.move({ t: 'catch' });
      const col = e.target.closest('[data-ucol]');
      if (col) { const c = ui.wild; ui.wild = null; if (!col.dataset.ucol) return ctx.rerender(); ui.sel = null; return ctx.move({ t: 'play', card: c, color: col.dataset.ucol }); }
      const el = e.target.closest('.hand [data-card]'); if (!el) return;
      const c = el.dataset.card, myTurn = g.actors.includes(S.mySeat), ok = (g.playable || []).includes(c);
      if (myTurn && ok) {
        if (U(c).col === 'k') { ui.wild = c; return ctx.rerender(); }
        ui.sel = null; return ctx.move({ t: 'play', card: c });
      }
      shake(el); ctx.toast(myTurn ? t('e.noMatch') : t('notTurn'));
    },
    after(ctx) {
      const { ui, S } = ctx, la = S.g.lastAct;
      const k = la ? la.n : 0, pk = S.g.pen ? S.g.pen.n : 0;
      if (ui.penN === undefined) ui.penN = pk;
      if (pk !== ui.penN) { ui.penN = pk; const p = S.g.pen;
        if (p.seat === S.mySeat) banner(p.by == null ? t('unoForgotMe') : t('unoCaughtMe', { n: nm(S, p.by) }));
        else banner(t('unoForgotOther', { n: nm(S, p.seat) })); }
      if (ui.lastN === undefined) { ui.lastN = k; return; }
      if (k !== ui.lastN) { ui.lastN = k; if (la && la.kind === 'play') { const v = U(la.card).v; if (v === 'f') banner('+4!'); else if (v === 'd') banner('+2!'); else if (v === 's') banner('⊘'); else if (v === 'r' && S.n > 2) banner('⇄'); } }
    }
  };

  /* ---------------- SCALA 40 e BURRACO ---------------- */
  const M = window.MELDS, SO = 'cdsh';
  const CFG = { scala40: { twosWild: false, distinctSuits: true }, burraco: { twosWild: true, distinctSuits: false } };
  function sortRummy(cards, mode) {
    const key = c => M.isJoker(c) ? [9, 99] : mode === 'rank' ? [M.rank(c), SO.indexOf(M.suit(c))] : [SO.indexOf(M.suit(c)), M.rank(c)];
    return cards.slice().sort((a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || (a < b ? -1 : 1); });
  }
  const meldHTML = (m, o = {}) => `<div class="meld ${o.target ? 'target' : ''} ${o.bur ? 'bur' : ''}" ${o.attach ? `data-meld="${m.id}"` : ''} title="${o.title || ''}">${m.cards.map(c => card(c, { xs: true })).join('')}${o.badge || ''}</div>`;
  function rummyRender(ctx, kind) {
    const { S, ui } = ctx, g = S.g, me = S.mySeat, cfg = CFG[kind];
    const isScala = kind === 'scala40';
    ui.sel = ui.sel instanceof Set ? ui.sel : new Set(); ui.pending = ui.pending || [];
    const mineAll = myHand(S);
    ui.pending = ui.pending.filter(p => p.every(c => mineAll.includes(c)));
    const pendingCards = new Set(ui.pending.flat());
    [...ui.sel].forEach(c => { if (!mineAll.includes(c) || pendingCards.has(c)) ui.sel.delete(c); });
    const mine = sortRummy(mineAll.filter(c => !pendingCards.has(c)), ui.sort);
    const myTurn = g.actors.includes(me) && g.state === 'play';
    const team = s => S.teams ? s % 2 : s;
    let h = opps(S, s => backs(cnt(g.hands[s])) + (isScala
      ? `<div class="tiny">${g.out[s] ? '❌ ' + t('eliminated') : (g.opened[s] ? '✅ ' + t('openedTag') : '⏳ ' + t('notOpenedYet'))} · ${t('penalty')} ${g.totals[s]}/${g.max}</div>`
      : `<div class="tiny">${g.took[team(s)] ? '📦 ' + t('tookPozz') : ''}</div>`));
    const top = g.top;
    const canDraw = myTurn && g.phase === 'draw';
    h += `<div class="center"><div class="pilebox" ${canDraw ? 'data-rdraw="stock"' : ''}>${back({ kind: 'blue' })}<span>${t('deck')}: ${g.stockN}</span>${canDraw ? `<button type="button" class="sm" data-rdraw="stock">${t('drawStock')}</button>` : ''}</div>
      <div class="pilebox">${isScala ? (top ? card(top) : '<div class="card" style="opacity:.25"></div>') : `<div class="melds" style="max-width:260px">${(g.disc || []).map(c => card(c, { xs: true })).join('') || '<div class="card sm" style="opacity:.25"></div>'}</div>`}
        <span>${t('discardBtn')}: ${g.discN}</span>${canDraw && g.discN ? `<button type="button" class="sm sec" data-rdraw="discard">${isScala ? t('takeDiscard') : t('takePile', { k: g.discN })}</button>` : ''}</div>
      ${!isScala ? `<div class="pilebox" style="font-size:1.6rem">📦<span>${t('pozzetto')}: ${g.pozzN}</span></div>` : ''}</div>`;
    // combinazioni in tavola
    const selArr = [...ui.sel];
    const canAttachTo = m => myTurn && g.phase === 'play' && selArr.length && (isScala ? g.opened[me] : true) && !!M.analyze([...m.cards, ...selArr], cfg);
    if (isScala) {
      h += `<div class="meldarea"><h4>${t('table')}</h4><div class="melds">${g.melds.map(m => meldHTML(m, { attach: true, target: canAttachTo(m), title: nm(S, m.owner) })).join('') || '<span class="tiny">—</span>'}</div></div>`;
    } else {
      const myT = me >= 0 ? team(me) : 0;
      const area = (k, title, attach) => `<div class="meldarea"><h4>${title}</h4><div class="melds">${g.melds[k].map(m => meldHTML(m, { attach, target: attach && canAttachTo(m), bur: m.cards.length >= 7,
        badge: m.cards.length >= 7 ? `<span class="tiny" style="align-self:center;margin-left:.3rem">${m.wild ? '⭐ ' + t('dirty') : '🌟 ' + t('clean')}</span>` : '' })).join('') || '<span class="tiny">—</span>'}</div></div>`;
      h += area(myT, me >= 0 ? t('ourMelds') : tName(S, 0), me >= 0) + area(1 - myT, me >= 0 ? t('theirMelds') + ': ' + tName(S, 1 - myT) : tName(S, 1), false);
    }
    // apertura in preparazione (Scala 40)
    if (isScala && me >= 0 && !g.opened[me] && ui.pending.length) {
      const tot = ui.pending.reduce((a, p) => a + (M.analyze(p, cfg) || { value: 0 }).value, 0);
      h += `<div class="pending">${ui.pending.map(p => meldHTML({ cards: (M.analyze(p, cfg) || { cards: p }).cards })).join('')}
            <button type="button" class="hot" data-ropen ${tot >= 40 ? '' : 'disabled'}>✅ ${t('openBtn', { p: tot })}</button><button type="button" class="sm ghost" data-rclear>${t('clear')}</button></div>`;
    }
    if (g.mustUse && myTurn) h += `<div class="info">⚠️ ${t('mustUse', { c: TV.cardLabel(g.mustUse) })} <button type="button" class="sm sec" data-rgive>${t('giveBack')}</button></div>`;
    h += status(S, g.phase === 'draw' ? t('yourTurn') + ' ' + t('drawFirstHint') : t('selectHint'));
    h += hand(mine, { sel: ui.sel });
    // pulsanti
    if (me >= 0) {
      const an = selArr.length >= 3 ? M.analyze(selArr, cfg) : null;
      const b = [`<button type="button" class="sm ghost" data-ui="sort">⇅ ${t('sort')}</button>`];
      if (myTurn && g.phase === 'play') {
        if (isScala && !g.opened[me]) b.push(`<button type="button" class="sec" data-raddopen ${an ? '' : 'disabled'}>➕ ${t('addOpen')}</button>`);
        else b.push(`<button type="button" class="sec" data-rmeld ${an ? '' : 'disabled'}>⬇ ${t('meldBtn')}</button>`);
        b.push(`<button type="button" class="hot" data-rdisc ${selArr.length === 1 ? '' : 'disabled'}>🗑 ${t('discardBtn')}</button>`);
      }
      h += `<div class="actions">${b.join('')}</div>`;
      if (myTurn && g.phase === 'play' && selArr.length) h += `<div class="info tiny">${selArr.length >= 3 ? (an ? t('meldPts', { p: an.value }) : '⚠️ ' + t('invalidSel')) : ''} · ${t('attachHint')}</div>`;
    }
    if (isScala) h += `<div class="info">❌ ${g.max} · ${[...Array(S.n).keys()].map(s => `${nm(S, s)} ${g.totals[s]}`).join(' · ')}</div>`;
    else h += `<div class="info">🎯 ${g.target} · ${tName(S, 0)} <b>${g.totals[0]}</b> – <b>${g.totals[1]}</b> ${tName(S, 1)}</div>`;
    if (isEnd(g)) {
      const r = g.result;
      if (isScala) {
        h += resultBox(ctx, endTitle(g), (r.champ !== undefined ? `<p><b>${t('winner', { w: nm(S, r.champ) })}</b></p>` : r.winner !== null ? `<p>${t('l.closed', { n: nm(S, r.winner) })}</p>` : '') +
          scoreTable(['', t('penalty'), t('total')], [...Array(S.n).keys()].map(s => ({ cls: s === r.winner || s === r.champ ? 'win-row' : '', cells: [nm(S, s) + (r.out[s] ? ' ❌' : ''), '+' + r.pen[s], r.totals[s]] }))));
      } else {
        const rr = r.res, row = (k, lab) => ({ cells: [lab, rr[0][k], rr[1][k]] });
        h += resultBox(ctx, endTitle(g), (r.winner !== undefined ? `<p><b>${t('winner', { w: tName(S, r.winner) })}</b></p>` : '') + scoreTable(['', tName(S, 0), tName(S, 1)], [
          row('base', t('b.base')), row('bur', t('b.bur')), row('close', t('b.close')), row('hand', t('b.hand')), row('pozz', t('b.pozz')),
          { cls: 'win-row', cells: [t('sr.hand'), rr[0].tot, rr[1].tot] }, { cells: [t('total'), r.totals[0], r.totals[1]] }]));
      }
    }
    return h;
  }
  function rummyClick(e, ctx, kind) {
    if (commonClick(e, ctx)) return;
    const { S, ui } = ctx, g = S.g, cfg = CFG[kind];
    const q = s => e.target.closest(s);
    const after = ok => ok && (ui.sel = new Set(), ctx.rerender());
    let x;
    if ((x = q('[data-rdraw]'))) return ctx.move({ t: 'draw', from: x.dataset.rdraw });
    if (q('[data-rgive]')) return ctx.move({ t: 'giveBack' });
    if (q('[data-rclear]')) { ui.pending = []; return ctx.rerender(); }
    if (q('[data-raddopen]')) { const s = [...ui.sel]; if (!M.analyze(s, cfg)) return ctx.toast(t('e.meld')); ui.pending.push(s); ui.sel = new Set(); return ctx.rerender(); }
    if (q('[data-ropen]')) { const melds = ui.pending; return ctx.move({ t: 'open', melds }).then(ok => { if (ok) ui.pending = []; after(ok); }); }
    if (q('[data-rmeld]')) return ctx.move({ t: 'meld', cards: [...ui.sel] }).then(after);
    if (q('[data-rdisc]')) { if (ui.sel.size !== 1) return ctx.toast(t('e.selectOne')); return ctx.move({ t: 'discard', card: [...ui.sel][0] }).then(after); }
    if ((x = q('[data-meld]'))) { if (!ui.sel.size) return; return ctx.move({ t: 'attach', cards: [...ui.sel], to: +x.dataset.meld }).then(after); }
    if ((x = q('.hand [data-card]'))) { const c = x.dataset.card; if (ui.sel.has(c)) ui.sel.delete(c); else ui.sel.add(c); return ctx.rerender(); }
  }
  G.scala40 = { render: ctx => rummyRender(ctx, 'scala40'), click: (e, ctx) => rummyClick(e, ctx, 'scala40') };
  G.burraco = { render: ctx => rummyRender(ctx, 'burraco'), click: (e, ctx) => rummyClick(e, ctx, 'burraco') };

  /* ---------------- LOST CITIES ---------------- */
  const LCOL = ['y', 'b', 'w', 'g', 'r'];
  const L = c => { const [, col, v] = c.split(':'); return { col, v: +v }; };
  G.lostcities = {
    render(ctx) {
      const { S, ui } = ctx, g = S.g, me = S.mySeat >= 0 ? S.mySeat : 0, op = 1 - me;
      const mine = myHand(S), myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      const playable = new Set(g.playable || []);
      if (ui.sel && !mine.includes(ui.sel)) ui.sel = null;
      let h = opps(S, s => backs(cnt(g.hands[s]), 'lcb') + `<div class="tiny">Σ ${g.totals[s]}</div>`);
      const canDrawPile = col => myTurn && g.phase === 'draw' && g.discN[col] && g.justDisc !== col;
      const selCol = ui.sel ? L(ui.sel).col : null;
      h += `<div class="lcboard">${LCOL.map(col => {
        const sc = g.scores, oSc = sc[op][LCOL.indexOf(col)], mSc = sc[me][LCOL.indexOf(col)];
        return `<div class="lccol"><span class="sc ${oSc < 0 ? 'neg' : ''}">${g.exp[op][col].length ? oSc : ''}</span>
          <div class="stack theirs">${g.exp[op][col].map(c => card(c, { xs: true })).join('')}</div>
          <div class="pile ${canDrawPile(col) || (myTurn && g.phase === 'play' && selCol === col) ? 'can' : ''}" data-lpile="${col}">${g.disc[col] ? card(g.disc[col], { xs: true }) : `<span style="font-size:1.3rem;opacity:.6">${TV.LC_ICON[col]}</span>`}</div>
          <div class="tiny">${t('lc.' + col)}${g.discN[col] > 1 ? ' (' + g.discN[col] + ')' : ''}</div>
          <div class="stack" data-lexp="${col}">${g.exp[me][col].map(c => card(c, { xs: true })).join('')}</div>
          <span class="sc ${mSc < 0 ? 'neg' : ''}">${g.exp[me][col].length ? mSc : ''}</span></div>`; }).join('')}</div>`;
      h += `<div class="center" style="min-height:auto"><div class="pilebox" ${myTurn && g.phase === 'draw' ? 'data-ldeck style="cursor:pointer"' : ''}>${back({ kind: 'lcb', sm: true })}<span>${t('deck')}: ${g.deckN}</span>
            ${myTurn && g.phase === 'draw' ? `<button type="button" class="sm" data-ldeck>${t('draw')}</button>` : ''}</div>
            <div class="info">${t('round', { a: g.round + 1, b: g.rounds })}<br>${nm(S, me)} <b>${g.totals[me]}</b> – <b>${g.totals[op]}</b> ${nm(S, op)}</div></div>`;
      h += status(S, g.phase === 'draw' ? t('drawPhase') : '') + hand(mine, { sel: new Set([ui.sel]), dim: c => myTurn && g.phase === 'play' && !playable.has(c) });
      if (myTurn && g.phase === 'play') h += `<div class="actions"><button type="button" class="hot" data-lplay ${ui.sel && playable.has(ui.sel) ? '' : 'disabled'}>🧭 ${t('expPlay')}</button>
            <button type="button" class="sec" data-ldisc ${ui.sel ? '' : 'disabled'}>🗑 ${t('expDisc')}</button></div>`;
      if (isEnd(g)) {
        const r = g.result;
        h += resultBox(ctx, endTitle(g) + ' · ' + t('round', { a: r.roundNo, b: g.rounds }), (r.winner !== undefined ? `<p><b>${r.winner === null ? t('tie') : t('winner', { w: nm(S, r.winner) })}</b></p>` : '') +
          scoreTable(['', ...LCOL.map(c => TV.LC_ICON[c]), 'Σ', t('total')], [0, 1].map(s => ({ cls: r.winner === s ? 'win-row' : '', cells: [nm(S, s), ...r.per[s], `<b>${r.round[s]}</b>`, r.totals[s]] }))));
      }
      return h;
    },
    click(e, ctx) {
      if (commonClick(e, ctx)) return;
      const { S, ui } = ctx, g = S.g, myTurn = g.actors.includes(S.mySeat) && g.state === 'play';
      const q = s => e.target.closest(s); let x;
      const done = ok => { if (ok) { ui.sel = null; ctx.rerender(); } };
      if (q('[data-ldeck]')) return ctx.move({ t: 'draw', from: 'deck' });
      if (q('[data-lplay]') && ui.sel) return ctx.move({ t: 'play', card: ui.sel }).then(done);
      if (q('[data-ldisc]') && ui.sel) return ctx.move({ t: 'discard', card: ui.sel }).then(done);
      if ((x = q('[data-lpile]'))) {
        if (myTurn && g.phase === 'draw') return ctx.move({ t: 'draw', from: x.dataset.lpile });
        if (myTurn && ui.sel && L(ui.sel).col === x.dataset.lpile) return ctx.move({ t: 'discard', card: ui.sel }).then(done);
        return;
      }
      if ((x = q('[data-lexp]')) && myTurn && ui.sel && L(ui.sel).col === x.dataset.lexp) return ctx.move({ t: 'play', card: ui.sel }).then(done);
      if ((x = q('.hand [data-card]'))) { ui.sel = ui.sel === x.dataset.card ? null : x.dataset.card; ctx.rerender(); }
    }
  };
})();
