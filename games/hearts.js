'use strict';
/* Hearts. In 4: classico, 13 carte a testa. In 2 (1 contro 1): 13 carte a testa, 26 restano nel mazzo;
   dopo ogni presa chi vince pesca per primo (carte coperte) e poi l'altro. 26 prese, tutti i 26 punti in gioco. */
const { shuffle, rnd } = require('./common');
const S = ['c', 'd', 's', 'h'];
const deck = () => { const d = []; for (const s of S) for (let v = 2; v <= 14; v++) d.push(s + v); return shuffle(d); };
const suit = c => c[0], val = c => +c.slice(1);
const pts = c => suit(c) === 'h' ? 1 : c === 's12' ? 13 : 0;
const DIRS = { 4: ['left', 'right', 'across', 'none'], 2: ['across', 'none'] };
const sortHand = h => h.sort((a, b) => S.indexOf(suit(a)) - S.indexOf(suit(b)) || val(a) - val(b));
function passTarget(g, s) { const n = g.n; return g.dir === 'left' ? (s + 1) % n : g.dir === 'right' ? (s + n - 1) % n : (s + n / 2) % n; }
function legal(g, seat) {
  const h = g.hands[seat];
  if (g.state !== 'play' || g.turn !== seat) return [];
  const first = g.tricks === 0;
  if (!g.table.length) {
    if (first && h.includes('c2')) return ['c2'];
    if (!g.broken) { const nh = h.filter(c => suit(c) !== 'h'); if (nh.length) return nh; }
    return h;
  }
  const f = h.filter(c => suit(c) === suit(g.table[0].card));
  if (f.length) return f;
  if (first) { const clean = h.filter(c => !pts(c)); if (clean.length) return clean; }
  return h;
}
function newHand(g) {
  const d = deck(); g.hands = [];
  for (let s = 0; s < g.n; s++) g.hands.push(sortHand(d.splice(0, 13)));
  g.stock = d; // 26 carte in 2, vuoto in 4
  g.dir = DIRS[g.n][g.handNo % DIRS[g.n].length];
  Object.assign(g, { table: [], tricks: 0, broken: false, taken: Array(g.n).fill(0), hist: Array.from({ length: g.n }, () => []), pts: Array(g.n).fill(0), last: null, trickWin: null,
                     passSel: Array(g.n).fill(null), result: null, drew: null });
  if (g.dir === 'none') startPlay(g); else g.state = 'pass';
}
function startPlay(g) {
  g.state = 'play';
  const h = g.hands.findIndex(x => x.includes('c2'));
  g.turn = h >= 0 ? h : (g.handNo + 1) % g.n;
}
function collect(ctx, g) {
  if (g.state !== 'trick') return;
  const w = g.trickWin;
  g.pts[w] += g.table.reduce((s, e) => s + pts(e.card), 0);
  g.taken[w] += g.table.length; g.tricks++;
  g.hist[w].push(g.table.map(e => e.card));
  g.last = { cards: g.table, winner: w, n: (g.last ? g.last.n : 0) + 1 };
  g.table = []; g.trickWin = null; g.turn = w; g.drew = null;
  if (g.stock.length) {
    g.drew = [];
    for (let k = 0; k < g.n; k++) { const s = (w + k) % g.n; g.hands[s].push(g.stock.shift()); sortHand(g.hands[s]); g.drew.push(s); }
  }
  if (g.hands.every(h => !h.length)) endHand(ctx, g); else g.state = 'play';
}
function endHand(ctx, g) {
  const add = g.pts.slice(), moon = add.findIndex(p => p === 26);
  if (moon >= 0) { for (let s = 0; s < g.n; s++) add[s] = s === moon ? 0 : 26; ctx.log('l.moon', { n: ctx.name(moon) }); }
  add.forEach((p, s) => { g.totals[s] += p; });
  g.result = { add, moon, totals: g.totals.slice() };
  if (Math.max(...g.totals) >= g.target) {
    const min = Math.min(...g.totals), w = g.totals.map((t, s) => t === min ? s : -1).filter(s => s >= 0);
    g.state = 'matchEnd'; g.result.winners = w; w.forEach(s => ctx.winSeat(s));
    ctx.log('l.winHearts', { w: w.map(s => ctx.name(s)).join(' & '), p: min });
  } else { g.state = 'handEnd'; ctx.log('l.handScore', { s: g.totals.map((t, s) => ctx.name(s) + ' ' + t).join(' · ') }); }
}
module.exports = {
  id: 'hearts', seats: [2, 4], teams: false, botDelay: 1600, opts: [{ id: 'target', vals: [50, 100], def: 100 }], legal,
  create(ctx, n, o) { const g = { n, target: o.target || 100, totals: Array(n).fill(0), handNo: 0 }; newHand(g); return g; },
  nextHand(ctx, g) { g.handNo++; newHand(g); },
  actors(g) { return g.state === 'pass' ? [...Array(g.n).keys()].filter(s => !g.passSel[s]) : g.state === 'play' ? [g.turn] : []; },
  move(ctx, g, seat, m) {
    if (m.t === 'pass') {
      if (g.state !== 'pass') return 'e.notNow';
      if (g.passSel[seat]) return 'e.passed';
      const cs = Array.isArray(m.cards) ? [...new Set(m.cards.map(String))] : [];
      if (cs.length !== 3 || !cs.every(c => g.hands[seat].includes(c))) return 'e.pass3';
      g.passSel[seat] = cs;
      if (g.passSel.every(Boolean)) {
        for (let s = 0; s < g.n; s++) g.hands[s] = g.hands[s].filter(c => !g.passSel[s].includes(c));
        for (let s = 0; s < g.n; s++) { const t = passTarget(g, s); g.hands[t].push(...g.passSel[s]); sortHand(g.hands[t]); }
        g.received = g.passSel.map((_, s) => g.passSel[[...Array(g.n).keys()].find(x => passTarget(g, x) === s)]);
        startPlay(g);
      }
      return null;
    }
    if (m.t !== 'play') return 'e.unknown';
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== seat) return 'e.turn';
    if (!g.hands[seat].includes(m.card)) return 'e.card';
    if (!legal(g, seat).includes(m.card)) {
      const h = g.hands[seat];
      if (g.tricks === 0 && !g.table.length && h.includes('c2')) return 'e.c2';
      if (g.table.length && h.some(c => suit(c) === suit(g.table[0].card))) return 'e.follow';
      if (!g.table.length) return 'e.broken';
      return 'e.firstPts';
    }
    g.hands[seat] = g.hands[seat].filter(c => c !== m.card);
    g.table.push({ seat, card: m.card });
    if (suit(m.card) === 'h') g.broken = true;
    if (g.table.length < g.n) { g.turn = (seat + 1) % g.n; return null; }
    const lead = suit(g.table[0].card);
    g.trickWin = g.table.filter(e => suit(e.card) === lead).sort((a, b) => val(b.card) - val(a.card))[0].seat;
    g.state = 'trick';
    ctx.later(() => collect(ctx, g), ctx.pause);
    return null;
  },
  view(g, seat) {
    return { turn: g.turn, state: g.state, table: g.table, last: g.last, result: g.result, trickWin: g.trickWin, dir: g.dir,
             hands: g.hands.map((h, s) => s === seat ? h : h.length), pts: g.pts, totals: g.totals, target: g.target, broken: g.broken,
             stockN: g.stock.length, drew: g.drew, hist: seat >= 0 ? g.hist[seat] : [], handNo: g.handNo, legal: seat >= 0 ? legal(g, seat) : [],
             passDone: g.passSel.map(Boolean), myPass: seat >= 0 ? g.passSel[seat] : null, passTo: seat >= 0 && g.state === 'pass' ? passTarget(g, seat) : null,
             received: g.state === 'play' && g.tricks === 0 && seat >= 0 && g.received ? g.received[seat] : null };
  },
  bot(g, seat) {
    const h = g.hands[seat];
    if (g.state === 'pass') {
      const danger = c => (c === 's12' ? 100 : 0) + (c === 's14' || c === 's13' ? 60 : 0) + (suit(c) === 'h' ? val(c) * 3 : val(c));
      return { t: 'pass', cards: h.slice().sort((a, b) => danger(b) - danger(a)).slice(0, 3) };
    }
    const L = legal(g, seat), P = c => ({ t: 'play', card: c });
    if (L.length === 1) return P(L[0]);
    if (!g.table.length) return P(L.slice().sort((a, b) => val(a) - val(b) || (suit(a) === 'h') - (suit(b) === 'h'))[0]);
    const lead = suit(g.table[0].card);
    const hi = Math.max(...g.table.filter(e => suit(e.card) === lead).map(e => val(e.card)));
    const onTable = g.table.reduce((s, e) => s + pts(e.card), 0);
    if (suit(L[0]) === lead) {
      const under = L.filter(c => val(c) < hi).sort((a, b) => val(b) - val(a));
      if (under.length) return P(under[0]);
      if (g.table.length === g.n - 1 && !onTable) return P(L.filter(c => c !== 's12').sort((a, b) => val(b) - val(a))[0] || L[0]);
      return P(L.slice().sort((a, b) => val(a) - val(b))[0]);
    }
    if (L.includes('s12')) return P('s12');
    return P(L.slice().sort((a, b) => (pts(b) - pts(a)) || (val(b) - val(a)))[0]);
  }
};
