'use strict';
/* Burraco: 2 mazzi + 4 jolly; i 2 sono matte (o naturali nella loro scala). 11 carte a testa + 2 pozzetti da 11.
   Si pesca 1 carta dal mazzo o si raccoglie TUTTO lo scarto. Una sola matta per combinazione.
   Quando finisci le carte prendi il pozzetto. Per chiudere servono pozzetto preso + almeno un burraco (7+ carte) e uno scarto finale.
   Punti: jolly 30, 2 20, A 15, 8-K 10, 3-7 5; burraco pulito 200, sporco 100; chiusura 100; pozzetto non preso -100. */
const M = require('./melds');
const { rnd } = require('./common');
const CFG = { twosWild: true, distinctSuits: false };
const cv = c => M.isJoker(c) ? 30 : M.rank(c) === 2 ? 20 : M.rank(c) === 1 ? 15 : M.rank(c) >= 8 ? 10 : 5;
const team = (g, s) => g.n === 4 ? s % 2 : s;
const isBurraco = m => m.cards.length >= 7;
const clean = m => !m.wild;
function newHand(g) {
  g.stock = M.rummyDeck();
  const first = (g.dealer + 1) % g.n;
  g.hands = Array.from({ length: g.n }, () => g.stock.splice(0, 11));
  g.pozz = [g.stock.splice(0, 11), g.stock.splice(0, 11)];
  g.discard = [g.stock.shift()];
  Object.assign(g, { melds: [[], []], took: [false, false], turn: first, phase: 'draw', state: 'play', result: null, lastAct: null, mid: 0, closer: null, justTook: null });
}
function takePozz(ctx, g, s) {   // restituisce false se non ci sono più pozzetti: la mano finisce
  const t = team(g, s);
  if (!g.pozz.length) { endHand(ctx, g, g.melds[t].some(isBurraco) ? s : null); return false; }
  g.took[t] = true; g.hands[s] = g.pozz.pop();
  ctx.log('l.pozz', { n: ctx.name(s) });
  return true;
}
function endHand(ctx, g, closerSeat) {
  const T = g.n === 4 ? 2 : 2;
  const res = [0, 1].map(t => {
    const ms = g.melds[t];
    const base = ms.reduce((a, m) => a + m.cards.reduce((x, c) => x + cv(c), 0), 0);
    const bur = ms.filter(isBurraco).reduce((a, m) => a + (clean(m) ? 200 : 100), 0);
    const close = closerSeat !== null && team(g, closerSeat) === t ? 100 : 0;
    const hand = g.hands.reduce((a, h, s) => a + (team(g, s) === t ? h.reduce((x, c) => x + cv(c), 0) : 0), 0);
    const pozz = g.took[t] ? 0 : -100;
    return { base, bur, close, hand: -hand, pozz, tot: base + bur + close - hand + pozz };
  });
  res.forEach((r, t) => { g.totals[t] += r.tot; });
  g.result = { res, totals: g.totals.slice(), closer: closerSeat };
  const [A, B] = g.totals;
  if (Math.max(A, B) >= g.target && A !== B) {
    const w = A > B ? 0 : 1; g.state = 'matchEnd'; g.result.winner = w; ctx.winTeam(w);
    ctx.log('l.winBy', { w: ctx.teamName(w), a: Math.max(A, B), b: Math.min(A, B) });
  } else { g.state = 'handEnd'; ctx.log('l.handScore', { s: `${A} – ${B}` }); }
  void T;
}
function ownAll(g, s, cards) { return cards.length && new Set(cards).size === cards.length && cards.every(c => g.hands[s].includes(c)); }
module.exports = {
  id: 'burraco', seats: [2, 4], teams: true, opts: [{ id: 'target', vals: [1005, 2005], def: 2005 }], CFG, cv,
  create(ctx, n, o, prev) { const g = { n, dealer: prev ? (prev.dealer + 1) % n : rnd(n), target: +o.target || 2005, totals: [0, 0] }; newHand(g); return g; },
  nextHand(ctx, g) { g.dealer = (g.dealer + 1) % g.n; newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, s, m) {
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== s) return 'e.turn';
    const t = team(g, s);
    const act = (kind, extra) => { g.lastAct = Object.assign({ seat: s, kind, n: (g.lastAct ? g.lastAct.n : 0) + 1 }, extra); };
    if (m.t === 'draw') {
      if (g.phase !== 'draw') return 'e.drawn';
      if (m.from === 'discard') {
        if (!g.discard.length) return 'e.emptyPile';
        g.justTook = g.discard.length === 1 ? g.discard[0] : null;
        act('takePile', { k: g.discard.length }); g.hands[s].push(...g.discard); g.discard = [];
      } else {
        if (!g.stock.length) { if (g.pozz.length) g.stock = g.pozz.pop().concat(); }
        if (!g.stock.length) { endHand(ctx, g, null); return null; }
        g.hands[s].push(g.stock.shift()); act('draw');
      }
      g.phase = 'play'; return null;
    }
    if (g.phase !== 'play') return 'e.drawFirst';
    const after = (k, melds) => {   // controlla quante carte devono restare
      if (!g.took[t]) return null;   // senza pozzetto puoi andare a zero (lo prendi "al volo")
      const hasBur = melds.some(isBurraco);
      return k >= (hasBur ? 1 : 2) ? null : hasBur ? 'e.keepOne' : 'e.needBurraco';
    };
    if (m.t === 'meld' || m.t === 'attach') {
      const cards = Array.isArray(m.cards) ? m.cards.map(String) : [];
      if (!ownAll(g, s, cards)) return 'e.card';
      let a, target;
      if (m.t === 'meld') { a = M.analyze(cards, CFG); if (!a) return 'e.meld'; }
      else { target = g.melds[t].find(x => x.id === +m.to); if (!target) return 'e.attach'; a = M.analyze([...target.cards, ...cards], CFG); if (!a) return 'e.attach'; }
      const sim = g.melds[t].map(x => x === target ? { cards: a.cards } : x);
      if (m.t === 'meld') sim.push({ cards: a.cards });
      const err = after(g.hands[s].length - cards.length, sim); if (err) return err;
      const obj = { type: a.type, cards: a.cards, wild: a.wild, wildRank: a.wildRank };
      if (m.t === 'meld') g.melds[t].push(Object.assign({ id: ++g.mid }, obj)); else Object.assign(target, obj);
      g.hands[s] = g.hands[s].filter(c => !cards.includes(c)); act(m.t);
      if (!g.hands[s].length) takePozz(ctx, g, s);
      return null;
    }
    if (m.t === 'discard') {
      const c = String(m.card);
      if (!g.hands[s].includes(c)) return 'e.card';
      const left = g.hands[s].length - 1;
      if (!left && g.took[t] && !g.melds[t].some(isBurraco)) return 'e.needBurraco';
      if (c === g.justTook && left > 0) return 'e.sameCard';
      g.justTook = null;
      g.hands[s] = g.hands[s].filter(x => x !== c); g.discard.push(c); act('discard', { card: c });
      if (!left) {
        if (g.took[t]) { ctx.log('l.closed', { n: ctx.name(s) }); endHand(ctx, g, s); return null; }
        if (!takePozz(ctx, g, s)) return null;
      }
      g.turn = (s + 1) % g.n; g.phase = 'draw'; return null;
    }
    return 'e.unknown';
  },
  view(g, seat) {
    return { turn: g.turn, phase: g.phase, state: g.state, melds: g.melds, top: g.discard[g.discard.length - 1] || null, discN: g.discard.length,
             disc: g.discard.slice(-12), stockN: g.stock.length, pozzN: g.pozz.length, took: g.took, hands: g.hands.map((h, s) => s === seat ? h : h.length),
             totals: g.totals, target: g.target, result: g.result, lastAct: g.lastAct,
             justTook: seat === g.turn ? g.justTook : null, bur: [0, 1].map(t => g.melds[t].filter(isBurraco).map(m => clean(m) ? 'c' : 'd')) };
  },
  bot(g, s) {
    const h = g.hands[s], t = team(g, s), mine = g.melds[t];
    const hasBur = () => mine.some(isBurraco);
    const minKeep = !g.took[t] ? 0 : hasBur() ? 1 : 2;
    if (g.phase === 'draw') {
      if (g.discard.length) {
        const top = g.discard[g.discard.length - 1];
        const useful = M.findAttach([top], mine, CFG, false) || M.findMelds([...h, top], CFG).some(x => x.includes(top));
        const roomOk = !g.took[t] || h.length + g.discard.length - 1 >= minKeep + 1;
        if (useful && roomOk && !M.isWild(top, CFG)) return { t: 'draw', from: 'discard' };
        if (g.discard.length >= 5 && M.findMelds([...h, ...g.discard], CFG).flat().length >= 6) return { t: 'draw', from: 'discard' };
      }
      return { t: 'draw', from: 'stock' };
    }
    const ms = M.findMelds(h, CFG).filter(x => h.length - x.length >= minKeep || !g.took[t]);
    for (const x of ms) if (M.analyze(x, CFG) && h.length - x.length >= minKeep) return { t: 'meld', cards: x };
    const wildOk = mine.some(m => m.cards.length >= 5 && !m.wild) ? false : true;
    const at = M.findAttach(h, mine, CFG, wildOk || h.length <= 3);
    if (at && h.length - 1 >= (g.took[t] ? (hasBur() || mine.find(x => x.id === at.to).cards.length + 1 >= 7 ? 1 : 2) : 0)) return { t: 'attach', cards: at.cards, to: at.to };
    if (h.length === 1) return { t: 'discard', card: h[0] };
    const opp = g.melds[1 - t];
    const feeds = c => M.findAttach([c], opp, CFG, false) ? 40 : 0;
    const score = c => M.uselessness(c, h, CFG, cv) - feeds(c) - (M.isWild(c, CFG) ? 500 : 0);
    const cand = h.filter(c => c !== g.justTook);
    return { t: 'discard', card: cand.sort((a, b) => score(b) - score(a))[0] };
  }
};
