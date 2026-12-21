'use strict';
/* Lost Cities: 2 giocatori, 5 colori, per colore 3 scommesse (valore 0) + carte 2..10. Mano di 8.
   Turno: gioca nella tua spedizione (crescente, scommesse prima dei numeri) o scarta sul mucchio del colore; poi pesca
   dal mazzo o dalla cima di uno scarto (non quello appena scartato). Fine round quando il mazzo finisce. */
const { shuffle, rnd } = require('./common');
const COL = ['y', 'b', 'w', 'g', 'r'];
const P = c => { const [, col, v] = c.split(':'); return { col, v: +v }; };
function makeDeck() { const d = []; for (const c of COL) { for (let k = 1; k <= 3; k++) d.push(`x:${c}:0:${k}`); for (let v = 2; v <= 10; v++) d.push(`x:${c}:${v}:1`); } return shuffle(d); }
const sortH = h => h.sort((a, b) => COL.indexOf(P(a).col) - COL.indexOf(P(b).col) || P(a).v - P(b).v || (a < b ? -1 : 1));
function expScore(cards) {
  if (!cards.length) return 0;
  const w = cards.filter(c => P(c).v === 0).length, s = cards.reduce((a, c) => a + P(c).v, 0);
  return (s - 20) * (1 + w) + (cards.length >= 8 ? 20 : 0);
}
const canPlay = (g, s, c) => { const e = g.exp[s][P(c).col]; if (!e.length) return true; const last = P(e[e.length - 1]).v; return P(c).v === 0 ? last === 0 : P(c).v > last; };
function newHand(g) {
  g.deck = makeDeck(); g.hands = [sortH(g.deck.splice(0, 8)), sortH(g.deck.splice(0, 8))];
  g.exp = [0, 1].map(() => Object.fromEntries(COL.map(c => [c, []])));
  g.disc = Object.fromEntries(COL.map(c => [c, []]));
  Object.assign(g, { turn: (g.starter + g.round) % 2, phase: 'play', state: 'play', justDisc: null, result: null, lastAct: null });
}
function endRound(ctx, g) {
  const sc = [0, 1].map(s => COL.map(c => expScore(g.exp[s][c])));
  const tot = sc.map(a => a.reduce((x, y) => x + y, 0));
  g.totals[0] += tot[0]; g.totals[1] += tot[1];
  g.result = { per: sc, round: tot, totals: g.totals.slice(), roundNo: g.round + 1 };
  if (g.round + 1 >= g.rounds) {
    const [A, B] = g.totals; g.state = 'matchEnd';
    if (A === B) { g.result.winner = null; ctx.log('l.tie'); }
    else { const w = A > B ? 0 : 1; g.result.winner = w; ctx.winSeat(w); ctx.log('l.winBy', { w: ctx.name(w), a: Math.max(A, B), b: Math.min(A, B) }); }
  } else { g.state = 'handEnd'; ctx.log('l.handScore', { s: `${ctx.name(0)} ${g.totals[0]} · ${ctx.name(1)} ${g.totals[1]}` }); }
}
module.exports = {
  id: 'lostcities', seats: [2], teams: false, opts: [{ id: 'rounds', vals: [1, 3], def: 3 }], expScore, canPlay,
  create(ctx, n, o) { const g = { n: 2, rounds: +o.rounds || 3, round: 0, starter: rnd(2), totals: [0, 0] }; newHand(g); return g; },
  nextHand(ctx, g) { g.round++; newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, seat, m) {
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== seat) return 'e.turn';
    if (m.t === 'play' || m.t === 'discard') {
      if (g.phase !== 'play') return 'e.drawNow';
      const c = String(m.card);
      if (!g.hands[seat].includes(c)) return 'e.card';
      const col = P(c).col;
      if (m.t === 'play') { if (!canPlay(g, seat, c)) return 'e.lcOrder'; g.exp[seat][col].push(c); g.justDisc = null; }
      else { g.disc[col].push(c); g.justDisc = col; }
      g.hands[seat] = g.hands[seat].filter(x => x !== c);
      g.phase = 'draw'; g.lastAct = { seat, kind: m.t, card: c };
      return null;
    }
    if (m.t === 'draw') {
      if (g.phase !== 'draw') return 'e.playFirst';
      let c;
      if (m.from === 'deck') c = g.deck.shift();
      else {
        if (!COL.includes(m.from)) return 'e.req';
        if (m.from === g.justDisc) return 'e.lcSame';
        if (!g.disc[m.from].length) return 'e.emptyPile';
        c = g.disc[m.from].pop();
      }
      g.hands[seat].push(c); sortH(g.hands[seat]);
      g.lastAct.from = m.from;
      g.phase = 'play'; g.justDisc = null; g.turn = 1 - seat;
      if (!g.deck.length) endRound(ctx, g);
      return null;
    }
    return 'e.unknown';
  },
  view(g, seat) {
    return { turn: g.turn, phase: g.phase, state: g.state, exp: g.exp, disc: Object.fromEntries(COL.map(c => [c, g.disc[c].slice(-1)[0] || null])),
             discN: Object.fromEntries(COL.map(c => [c, g.disc[c].length])), deckN: g.deck.length, justDisc: g.justDisc,
             hands: g.hands.map((h, s) => s === seat ? h : h.length), totals: g.totals, round: g.round, rounds: g.rounds, result: g.result,
             lastAct: g.lastAct, scores: [0, 1].map(s => COL.map(c => expScore(g.exp[s][c]))),
             playable: seat >= 0 && g.turn === seat && g.phase === 'play' ? g.hands[seat].filter(c => canPlay(g, seat, c)) : [] };
  },
  bot(g, seat) {
    const h = g.hands[seat], opp = 1 - seat;
    if (g.phase === 'draw') {
      for (const col of COL) {
        const top = g.disc[col].slice(-1)[0];
        if (top && col !== g.justDisc && g.exp[seat][col].length && canPlay(g, seat, top) && P(top).v > 0) return { t: 'draw', from: col };
      }
      return { t: 'draw', from: 'deck' };
    }
    const potential = col => h.filter(c => P(c).col === col).reduce((a, c) => a + (P(c).v || 4), 0) + g.exp[seat][col].reduce((a, c) => a + P(c).v, 0);
    let best = null;
    for (const c of h) {
      if (!canPlay(g, seat, c)) continue;
      const { col, v } = P(c), e = g.exp[seat][col];
      const last = e.length ? P(e[e.length - 1]).v : (v === 0 ? 0 : 1);
      const lowerInHand = h.filter(x => P(x).col === col && P(x).v < v && canPlay(g, seat, x)).length;
      if (lowerInHand) continue;
      let s = 0;
      if (e.length) s = 50 - (v - last) * 6;
      else s = potential(col) >= (g.deck.length > 20 ? 22 : 30) ? 30 - v : -999;
      if (v === 0 && !e.length && potential(col) < 30) s = -999;
      if (!best || s > best.s) best = { c, s };
    }
    if (best && best.s > 0) return { t: 'play', card: best.c };
    const useless = c => { const { col, v } = P(c); const e = g.exp[seat][col];
      let u = 0; if (e.length && !canPlay(g, seat, c)) u += 50; if (!e.length) u += 20 - potential(col) / 3;
      const oe = g.exp[opp][col]; if (oe.length && P(oe[oe.length - 1]).v < v) u -= 30; return u + (10 - v); };
    return { t: 'discard', card: h.slice().sort((a, b) => useless(b) - useless(a))[0] };
  }
};
