'use strict';
/* Tressette: niente briscola, obbligo di rispondere al seme. Forza: 3 2 A R C F 7 6 5 4.
   Punti in terzi: Asso 3/3, 3-2-figure 1/3, ultima presa 3/3. In 2 si pesca dal mazzo e le carte pescate si mostrano. */
const { italianDeck, itSuit: suit, itVal: val, deal, rnd } = require('./common');
const RANK = { 3: 10, 2: 9, 1: 8, 10: 7, 9: 6, 8: 5, 7: 4, 6: 3, 5: 2, 4: 1 };
const THIRDS = { 1: 3, 2: 1, 3: 1, 8: 1, 9: 1, 10: 1 };
const thirds = c => THIRDS[val(c)] || 0;
const team = (n, s) => n === 4 ? s % 2 : s;
function legal(g, seat) {
  const h = g.hands[seat];
  if (!g.table.length) return h;
  const f = h.filter(c => suit(c) === suit(g.table[0].card));
  return f.length ? f : h;
}
function newHand(g) {
  const first = (g.dealer + 1) % g.n, deck = italianDeck();
  Object.assign(g, { deck, hands: deal(deck, g.n, 10, first), table: [], turn: first, th: [0, 0], taken: [0, 0], state: 'play',
                     trickWin: null, last: null, drawn: null, result: null, tricks: 0 });
}
function collect(ctx, g) {
  if (g.state !== 'trick') return;
  const w = g.trickWin, t = team(g.n, w);
  g.th[t] += g.table.reduce((s, e) => s + thirds(e.card), 0);
  g.taken[t] += g.table.length; g.tricks++;
  g.last = { cards: g.table, winner: w };
  g.table = []; g.trickWin = null; g.turn = w;
  g.drawn = null;
  if (g.deck.length) { g.drawn = []; for (let k = 0; k < g.n; k++) { const s = (w + k) % g.n; const c = g.deck.shift(); g.hands[s].push(c); g.drawn.push({ seat: s, card: c }); } }
  if (g.hands.every(h => !h.length)) {
    g.th[t] += 3;   // ultima presa
    const p = g.th.map(x => Math.floor(x / 3));
    g.totals[0] += p[0]; g.totals[1] += p[1];
    g.result = { pts: p, thirds: g.th.slice(), lastTeam: t, totals: g.totals.slice() };
    const [A, B] = g.totals;
    if (Math.max(A, B) >= g.target && A !== B) {
      const win = A > B ? 0 : 1; g.state = 'matchEnd'; g.result.winner = win; ctx.winTeam(win);
      ctx.log('l.winBy', { w: ctx.teamName(win), a: Math.max(A, B), b: Math.min(A, B) });
    } else { g.state = 'handEnd'; ctx.log('l.handScore', { s: `${A} – ${B}` }); }
  } else g.state = 'play';
}
module.exports = {
  id: 'tressette', seats: [2, 4], teams: true, opts: [{ id: 'target', vals: [21, 31, 41], def: 31 }], legal,
  create(ctx, n, o, prev) { const g = { n, dealer: prev ? (prev.dealer + 1) % n : rnd(n), target: o.target || 31, totals: [0, 0] }; newHand(g); return g; },
  nextHand(ctx, g) { g.dealer = (g.dealer + 1) % g.n; newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, seat, m) {
    if (m.t !== 'play') return 'e.unknown';
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== seat) return 'e.turn';
    if (!g.hands[seat].includes(m.card)) return 'e.card';
    if (!legal(g, seat).includes(m.card)) return 'e.follow';
    g.hands[seat] = g.hands[seat].filter(c => c !== m.card);
    g.table.push({ seat, card: m.card });
    if (g.table.length < g.n) { g.turn = (seat + 1) % g.n; return null; }
    const lead = suit(g.table[0].card);
    g.trickWin = g.table.filter(e => suit(e.card) === lead).sort((a, b) => RANK[val(b.card)] - RANK[val(a.card)])[0].seat;
    g.state = 'trick';
    ctx.later(() => collect(ctx, g), ctx.pause);
    return null;
  },
  view(g, seat) {
    return { turn: g.turn, state: g.state, table: g.table, last: g.last, result: g.result, trickWin: g.trickWin, drawn: g.drawn,
             hands: g.hands.map((h, s) => s === seat ? h : h.length), deckN: g.deck.length, taken: g.taken, totals: g.totals, target: g.target,
             legal: seat >= 0 && g.state === 'play' && g.turn === seat ? legal(g, seat) : [] };
  },
  bot(g, seat) {
    const L = legal(g, seat), P = c => ({ t: 'play', card: c });
    const low = L.slice().sort((a, b) => thirds(a) - thirds(b) || RANK[val(a)] - RANK[val(b)]);
    if (!g.table.length) {
      const strong = L.filter(c => val(c) === 3 || (val(c) === 2 && g.hands[seat].includes(suit(c) + '3')));
      return P(strong[0] || low[0]);
    }
    const lead = suit(g.table[0].card);
    const best = g.table.filter(e => suit(e.card) === lead).sort((a, b) => RANK[val(b.card)] - RANK[val(a.card)])[0];
    if (g.n === 4 && team(4, best.seat) === team(4, seat)) {
      const give = L.filter(c => suit(c) !== lead || RANK[val(c)] < RANK[val(best.card)]).sort((a, b) => thirds(b) - thirds(a));
      return P(give[0] || low[0]);
    }
    const onTable = g.table.reduce((s, e) => s + thirds(e.card), 0);
    const wins = L.filter(c => suit(c) === lead && RANK[val(c)] > RANK[val(best.card)]).sort((a, b) => RANK[val(a)] - RANK[val(b)]);
    if (wins.length && (onTable >= 1 || g.table.length === g.n - 1 || thirds(wins[0]) >= 1)) return P(wins[0]);
    return P(low[0]);
  }
};
