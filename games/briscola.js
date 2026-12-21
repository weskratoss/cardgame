'use strict';
const { italianDeck, itSuit: suit, itVal: val, deal, rnd } = require('./common');
const PTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const RANK = { 1: 10, 3: 9, 10: 8, 9: 7, 8: 6, 7: 5, 6: 4, 5: 3, 4: 2, 2: 1 };
const pts = c => PTS[val(c)] || 0;
const beats = (a, b, tr) => suit(a) === suit(b) ? RANK[val(a)] > RANK[val(b)] : suit(a) === tr;
const team = (n, s) => n === 4 ? s % 2 : s;

function collect(ctx, g) {
  if (g.state !== 'trick') return;
  const w = g.trickWin, t = team(g.n, w);
  g.pts[t] += g.table.reduce((s, e) => s + pts(e.card), 0);
  g.taken[t] += g.table.length;
  g.hist[t].push(g.table.map(e => e.card));
  g.last = { cards: g.table, winner: w, n: (g.last ? g.last.n : 0) + 1 };
  g.table = []; g.trickWin = null;
  for (let k = 0; k < g.n; k++) { const s = (w + k) % g.n; if (g.deck.length) g.hands[s].push(g.deck.shift()); }
  g.turn = w;
  if (g.hands.every(h => !h.length)) {
    const [a, b] = g.pts, winner = a > b ? 0 : b > a ? 1 : null;
    g.state = 'matchEnd'; g.result = { pts: g.pts.slice(), winner };
    if (winner === null) ctx.log('l.tie60');
    else { ctx.winTeam(winner); ctx.log('l.winBy', { w: ctx.teamName(winner), a: Math.max(a, b), b: Math.min(a, b) }); }
  } else g.state = 'play';
}
module.exports = {
  id: 'briscola', seats: [2, 4], teams: true, opts: [], botDelay: 1600,
  create(ctx, n, o, prev) {
    const dealer = prev ? (prev.dealer + 1) % n : rnd(n), first = (dealer + 1) % n, deck = italianDeck();
    return { n, dealer, deck, briscola: deck[deck.length - 1], hands: deal(deck, n, 3, first), table: [], turn: first,
             pts: [0, 0], taken: [0, 0], hist: [[], []], state: 'play', trickWin: null, last: null, result: null };
  },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, seat, m) {
    if (m.t !== 'play') return 'e.unknown';
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== seat) return 'e.turn';
    if (!g.hands[seat].includes(m.card)) return 'e.card';
    g.hands[seat] = g.hands[seat].filter(c => c !== m.card);
    g.table.push({ seat, card: m.card });
    if (g.table.length < g.n) { g.turn = (seat + 1) % g.n; return null; }
    let best = g.table[0];
    for (const e of g.table.slice(1)) if (beats(e.card, best.card, suit(g.briscola))) best = e;
    g.state = 'trick'; g.trickWin = best.seat;
    ctx.later(() => collect(ctx, g), ctx.pause);
    return null;
  },
  view(g, seat) {
    return { turn: g.turn, state: g.state, table: g.table, last: g.last, result: g.result, trickWin: g.trickWin,
             hands: g.hands.map((h, s) => s === seat ? h : h.length), deckN: g.deck.length, briscola: g.briscola, taken: g.taken,
             pts: g.pts, hist: seat >= 0 ? g.hist[team(g.n, seat)] : [] };
  },
  bot(g, seat) {
    const hand = g.hands[seat], trump = suit(g.briscola);
    const cheap = c => pts(c) * 10 + RANK[val(c)] + (suit(c) === trump ? 100 : 0);
    const byCheap = hand.slice().sort((a, b) => cheap(a) - cheap(b));
    const P = c => ({ t: 'play', card: c });
    if (!g.table.length) return P(byCheap[0]);
    let best = g.table[0];
    for (const e of g.table.slice(1)) if (beats(e.card, best.card, trump)) best = e;
    const onTable = g.table.reduce((s, e) => s + pts(e.card), 0);
    if (g.n === 4 && team(4, best.seat) === team(4, seat)) {
      const load = hand.filter(c => suit(c) !== trump).sort((a, b) => pts(b) - pts(a))[0];
      return P(load && (g.table.length === 3 || pts(load) <= 4) ? load : byCheap[0]);
    }
    const win = hand.filter(c => beats(c, best.card, trump)).sort((a, b) => cheap(a) - cheap(b))[0];
    if (win && (suit(win) !== trump || onTable >= 4 || (g.table.length === g.n - 1 && onTable >= 2))) return P(win);
    return P(byCheap[0]);
  }
};
