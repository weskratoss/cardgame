'use strict';
/* UNO!: 108 carte. Valori: 0-9, s=stop, r=cambio giro, d=+2, w=jolly cambia colore, f=jolly +4.
   Id: "u:<colore>:<valore>:<copia>" (colore r/y/g/b, oppure k per i jolly). */
const { shuffle, rnd } = require('./common');
const COL = ['r', 'y', 'g', 'b'];
function makeDeck() {
  const d = [];
  for (const c of COL) {
    d.push(`u:${c}:0:a`);
    for (const v of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 's', 'r', 'd']) d.push(`u:${c}:${v}:a`, `u:${c}:${v}:b`);
  }
  for (let i = 1; i <= 4; i++) d.push(`u:k:w:${i}`, `u:k:f:${i}`);
  return shuffle(d);
}
const P = c => { const [, col, v] = c.split(':'); return { col, v }; };
const value = c => { const { v } = P(c); return /\d/.test(v) ? +v : (v === 'w' || v === 'f') ? 50 : 20; };
const playable = (g, c) => { const { col, v } = P(c); if (col === 'k') return true; const t = P(g.top); return col === g.color || v === t.v; };
const UNO_GRACE = 3500;   // ms per dire UNO! dopo aver giocato la penultima carta
const nxt = (g, s, k = 1) => ((s + g.dir * k) % g.n + g.n * 2) % g.n;
function draw(g, s, k) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!g.pile.length) { g.pile = shuffle(g.discard); g.discard = []; }
    if (!g.pile.length) break;
    const c = g.pile.shift(); g.hands[s].push(c); got.push(c);
  }
  if (g.hands[s].length > 1) g.safe[s] = false;
  return got;
}
function newHand(g) {
  g.pile = makeDeck(); g.hands = [];
  for (let s = 0; s < g.n; s++) g.hands.push(g.pile.splice(0, 7));
  let i = g.pile.findIndex(c => /^\d$/.test(P(c).v));
  g.top = g.pile.splice(i, 1)[0]; g.discard = [];
  g.color = P(g.top).col; g.dir = 1; g.turn = (g.dealer + 1) % g.n;
  Object.assign(g, { state: 'play', drawnCard: null, safe: Array(g.n).fill(false), vuln: null, vulnUntil: 0, pen: null, lastAct: null, result: null, actN: 0 });
}
function endRound(ctx, g, w) {
  const pts = g.hands.reduce((s, h, i) => s + (i === w ? 0 : h.reduce((a, c) => a + value(c), 0)), 0);
  g.totals[w] += pts;
  g.result = { winner: w, pts, totals: g.totals.slice(), hands: g.hands.map(h => h.slice()) };
  if (!g.target || g.totals[w] >= g.target) {
    g.state = 'matchEnd'; ctx.winSeat(w); ctx.log('l.unoWin', { n: ctx.name(w), p: g.totals[w] });
  } else { g.state = 'handEnd'; ctx.log('l.unoRound', { n: ctx.name(w), p: pts }); }
}
module.exports = {
  id: 'uno', seats: [2, 3, 4, 5, 6, 7, 8], teams: false, botDelay: 1300, opts: [{ id: 'target', vals: [0, 200, 500], def: 200 }], playable,
  create(ctx, n, o, prev) { const g = { n, dealer: prev ? (prev.dealer + 1) % n : rnd(n), target: o.target === undefined ? 200 : +o.target, totals: Array(n).fill(0) }; newHand(g); return g; },
  nextHand(ctx, g) { g.dealer = (g.dealer + 1) % g.n; newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, seat, m) {
    if (g.state !== 'play') return 'e.wait';
    if (m.t === 'uno') {
      if (g.hands[seat].length > 2) return 'e.notNow';
      g.safe[seat] = true; if (g.vuln === seat) g.vuln = null;
      ctx.log('l.uno', { n: ctx.name(seat) }); g.actN++; return null;
    }
    if (m.t === 'catch') {
      if (g.vuln === null || g.vuln === seat) return 'e.noCatch';
      const v = g.vuln; g.vuln = null; draw(g, v, 2);
      g.pen = { seat: v, by: seat, n: ++g.actN };
      ctx.log('l.caught', { a: ctx.name(seat), b: ctx.name(v) }); return null;
    }
    if (g.turn !== seat) return 'e.turn';
    if (m.t === 'draw') {
      if (g.drawnCard) return 'e.drawn';
      const [c] = draw(g, seat, 1);
      g.lastAct = { seat, kind: 'draw', n: ++g.actN };
      if (c && playable(g, c)) { g.drawnCard = c; return null; }
      g.turn = nxt(g, seat); return null;
    }
    if (m.t === 'pass') {
      if (!g.drawnCard) return 'e.drawFirst';
      g.drawnCard = null; g.turn = nxt(g, seat); g.lastAct = { seat, kind: 'pass', n: ++g.actN }; return null;
    }
    if (m.t !== 'play') return 'e.unknown';
    const c = String(m.card);
    if (!g.hands[seat].includes(c)) return 'e.card';
    if (g.drawnCard && c !== g.drawnCard) return 'e.onlyDrawn';
    if (!playable(g, c)) return 'e.noMatch';
    const { col, v } = P(c);
    if (col === 'k' && !COL.includes(m.color)) return 'e.color';
    g.hands[seat] = g.hands[seat].filter(x => x !== c);
    g.discard.push(g.top); g.top = c; g.color = col === 'k' ? m.color : col; g.drawnCard = null;
    if (m.uno) g.safe[seat] = true;
    const left = g.hands[seat].length;
    if (left === 1 && !g.safe[seat]) {
      // non ha detto UNO!: ha pochi secondi per rimediare, poi pesca 2 carte (penalità automatica)
      g.vuln = seat; g.vulnUntil = Date.now() + UNO_GRACE;
      ctx.later(() => {
        if (g.vuln === seat) g.vuln = null;
        if (g.state !== 'play' || g.hands[seat].length !== 1 || g.safe[seat]) return;
        draw(g, seat, 2); g.pen = { seat, by: null, n: ++g.actN };
        ctx.log('l.unoForgot', { n: ctx.name(seat) });
      }, UNO_GRACE);
    }
    let effect = null, victim = null;
    if (v === 'r') { if (g.n === 2) effect = 'skip'; else { g.dir *= -1; effect = 'rev'; } }
    g.lastAct = { seat, kind: 'play', card: c, color: g.color, n: ++g.actN };
    if (!left) { endRound(ctx, g, seat); return null; }
    let step = 1;
    if (v === 's' || (v === 'r' && g.n === 2)) { step = 2; victim = nxt(g, seat); effect = 'skip'; }
    if (v === 'd') { victim = nxt(g, seat); draw(g, victim, 2); step = 2; effect = 'd2'; }
    if (v === 'f') { victim = nxt(g, seat); draw(g, victim, 4); step = 2; effect = 'd4'; }
    g.lastAct.effect = effect; g.lastAct.victim = victim;
    g.turn = nxt(g, seat, step);
    return null;
  },
  view(g, seat) {
    return { turn: g.turn, state: g.state, top: g.top, color: g.color, dir: g.dir, pileN: g.pile.length, result: g.result,
             hands: g.hands.map((h, s) => s === seat ? h : h.length), totals: g.totals, target: g.target, vuln: g.vuln, safe: g.safe,
             drawnCard: seat === g.turn ? g.drawnCard : null, lastAct: g.lastAct, pen: g.pen, vulnLeft: g.vuln !== null ? Math.max(0, g.vulnUntil - Date.now()) : 0,
             playable: seat >= 0 && seat === g.turn && g.state === 'play' ? g.hands[seat].filter(c => (!g.drawnCard || c === g.drawnCard) && playable(g, c)) : [] };
  },
  bot(g, seat) {
    const h = g.hands[seat];
    const can = h.filter(c => (!g.drawnCard || c === g.drawnCard) && playable(g, c));
    if (!can.length) return g.drawnCard ? { t: 'pass' } : { t: 'draw' };
    const next = nxt(g, seat), danger = g.hands[next].length <= 2;
    const score = c => { const { col, v } = P(c);
      if (col === 'k') return danger ? (v === 'f' ? 90 : 10) : (h.length <= 2 ? 50 : -20 - (v === 'f' ? 5 : 0));
      let s = 30 + (/\d/.test(v) ? +v : 12);
      if (danger && 'sdr'.includes(v)) s += 60;
      s += h.filter(x => P(x).col === col).length * 3; return s; };
    const c = can.sort((a, b) => score(b) - score(a))[0];
    const cnt = {}; h.forEach(x => { const k = P(x).col; if (k !== 'k') cnt[k] = (cnt[k] || 0) + 1; });
    const color = COL.slice().sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0))[0];
    return { t: 'play', card: c, color, uno: h.length === 2 && Math.random() > 0.15 };   // ogni tanto il computer se ne dimentica: pizzicalo!
  }
};
