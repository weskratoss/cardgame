'use strict';
const { italianDeck, itSuit: suit, itVal: val, deal, rnd, IT_SUITS } = require('./common');
const PRIM = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };
const team = (n, s) => n === 4 ? s % 2 : s;
function options(card, table) {
  const v = val(card), same = table.filter(c => val(c) === v);
  if (same.length) return same.map(c => [c]);
  const out = [], n = Math.min(table.length, 14);
  for (let m = 1; m < (1 << n); m++) {
    if ((m & (m - 1)) === 0) continue;
    let s = 0; const pick = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) { s += val(table[i]); pick.push(table[i]); if (s > v) break; }
    if (s === v) out.push(pick);
  }
  return out;
}
function primiera(cards) {
  let tot = 0;
  for (const s of IT_SUITS) { const vs = cards.filter(c => suit(c) === s).map(c => PRIM[val(c)]); if (!vs.length) return 0; tot += Math.max(...vs); }
  return tot;
}
function newHand(g) {
  const first = (g.dealer + 1) % g.n;
  let deck, table;
  do { deck = italianDeck(); table = deck.splice(0, 4); } while (table.filter(c => val(c) === 10).length >= 3);
  Object.assign(g, { deck, table, hands: deal(deck, g.n, 3, first), caps: [[], []], hist: [[], []], show: null, scope: [0, 0], lastCap: null, turn: first, first,
                     state: 'play', last: null, result: null });
}
const SHOW_MS = 2000;
function resolve(ctx, g) {
  if (g.state !== 'show') return;
  const { seat, card, take, n } = g.show, t = team(g.n, seat);
  g.show = null; g.state = 'play';
  const lastOfAll = !g.deck.length && g.hands.every(h => !h.length);
  g.table = g.table.filter(c => !take.includes(c));
  g.caps[t].push(card, ...take); g.lastCap = t; g.hist[t].push([card, ...take]);
  const scopa = !g.table.length && !lastOfAll;
  if (scopa) g.scope[t]++;
  g.last = { seat, card, take, scopa, n };
  advance(ctx, g, seat);
}
function advance(ctx, g, seat) {
  if (g.hands.every(h => !h.length)) {
    if (g.deck.length) { const h = deal(g.deck, g.n, 3, g.first); h.forEach((x, i) => { g.hands[i] = x; }); }
    else {
      if (g.table.length && g.lastCap !== null) { g.caps[g.lastCap].push(...g.table); g.hist[g.lastCap].push(g.table.slice()); g.last.rest = { team: g.lastCap, cards: g.table.slice() }; g.table = []; }
      score(ctx, g); return;
    }
  }
  g.turn = (seat + 1) % g.n;
}
function score(ctx, g) {
  const c = g.caps, cmp = (a, b) => a > b ? 0 : b > a ? 1 : null;
  const cards = [c[0].length, c[1].length];
  const denari = [0, 1].map(t => c[t].filter(x => suit(x) === 'D').length);
  const sette = c[0].includes('D7') ? 0 : c[1].includes('D7') ? 1 : null;
  const prim = [primiera(c[0]), primiera(c[1])];
  const r = { cards, denari, sette, prim, scope: g.scope.slice(), w: { cards: cmp(...cards), denari: cmp(...denari), sette, prim: cmp(...prim) } };
  r.pts = [0, 1].map(t => g.scope[t] + ['cards', 'denari', 'sette', 'prim'].filter(k => r.w[k] === t).length);
  g.totals[0] += r.pts[0]; g.totals[1] += r.pts[1]; r.totals = g.totals.slice();
  g.result = r;
  const [A, B] = g.totals;
  if (Math.max(A, B) >= g.target && A !== B) {
    const w = A > B ? 0 : 1; g.state = 'matchEnd'; r.winner = w; ctx.winTeam(w);
    ctx.log('l.winBy', { w: ctx.teamName(w), a: Math.max(A, B), b: Math.min(A, B) });
  } else { g.state = 'handEnd'; ctx.log('l.handScore', { s: `${A} – ${B}` }); }
}
module.exports = {
  id: 'scopa', seats: [2, 4], teams: true, botDelay: 1700, opts: [{ id: 'target', vals: [11, 21, 31], def: 11 }], options,
  create(ctx, n, o, prev) { const g = { n, dealer: prev ? (prev.dealer + 1) % n : rnd(n), target: o.target || 11, totals: [0, 0] }; newHand(g); return g; },
  nextHand(ctx, g) { g.dealer = (g.dealer + 1) % g.n; newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, seat, m) {
    if (m.t !== 'play') return 'e.unknown';
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== seat) return 'e.turn';
    const card = m.card;
    if (!g.hands[seat].includes(card)) return 'e.card';
    const t = team(g.n, seat), opts = options(card, g.table);
    let chosen = null;
    if (opts.length) {
      const key = a => a.slice().sort().join(',');
      if (Array.isArray(m.take) && m.take.length) chosen = opts.find(o => key(o) === key(m.take.map(String)));
      if (!chosen) chosen = opts.length === 1 ? opts[0] : opts.slice().sort((a, b) => (b.includes('D7') - a.includes('D7')) || (b.length - a.length))[0];
    }
    g.hands[seat] = g.hands[seat].filter(c => c !== card);
    const n = (g.last ? g.last.n : 0) + 1;
    if (chosen) {
      // la presa resta in mostra per qualche istante: tutti vedono cosa viene preso
      g.state = 'show'; g.show = { seat, card, take: chosen, n };
      ctx.later(() => resolve(ctx, g), SHOW_MS);
      return null;
    }
    g.table.push(card); g.last = { seat, card, take: [], scopa: false, n };
    advance(ctx, g, seat);
    return null;
  },
  view(g, seat) {
    return { turn: g.turn, state: g.state, table: g.table, last: g.last, result: g.result, hands: g.hands.map((h, s) => s === seat ? h : h.length),
             deckN: g.deck.length, caps: g.caps.map(c => c.length), capD: g.caps.map(c => c.filter(x => suit(x) === 'D').length),
             scope: g.scope, totals: g.totals, target: g.target, show: g.show, hist: seat >= 0 ? g.hist[team(g.n, seat)] : [] };
  },
  bot(g, seat) {
    const hand = g.hands[seat];
    let best = null;
    for (const card of hand) for (const take of options(card, g.table)) {
      const all = [card, ...take], left = g.table.length - take.length;
      const sc = (left === 0 ? 100 : 0) + (all.includes('D7') ? 60 : 0) + all.filter(c => suit(c) === 'D').length * 6
               + all.filter(c => val(c) === 7).length * 8 + all.filter(c => val(c) === 6).length * 3 + all.length * 2;
      if (!best || sc > best.sc) best = { card, take, sc };
    }
    if (best) return { t: 'play', card: best.card, take: best.take };
    const risk = c => { const s = g.table.reduce((a, x) => a + val(x), 0) + val(c); return (suit(c) === 'D' ? 6 : 0) + (val(c) === 7 ? 10 : 0) + (val(c) === 6 ? 3 : 0) + (s <= 10 ? 8 : 0) - val(c) * 0.3; };
    return { t: 'play', card: hand.slice().sort((a, b) => risk(a) - risk(b))[0], take: [] };
  }
};
