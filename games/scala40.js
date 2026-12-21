'use strict';
/* Scala 40: 2 mazzi + 4 jolly, 13 carte a testa. Si pesca dal mazzo o dallo scarto (se non hai aperto, la carta
   presa dallo scarto va usata per aprire). Apertura con almeno 40 punti. Poi calate e attacchi liberi.
   Si chiude scartando l'ultima carta. Penalità: carte in mano (jolly 25, A 11, figure 10), 100 se non hai aperto.
   Chi arriva a 101 è eliminato; vince l'ultimo rimasto. */
const M = require('./melds');
const { rnd } = require('./common');
const CFG = { twosWild: false, distinctSuits: true };
const handVal = c => M.isJoker(c) ? 25 : M.rank(c) === 1 ? 11 : M.rank(c) >= 11 ? 10 : M.rank(c);
const MAX = 101;
const nextActive = (g, s) => { for (let k = 1; k <= g.n; k++) { const x = (s + k) % g.n; if (!g.out[x]) return x; } return s; };
function newHand(g) {
  g.stock = M.rummyDeck();
  g.hands = Array.from({ length: g.n }, (_, s) => g.out[s] ? [] : g.stock.splice(0, 13));
  g.discard = [g.stock.shift()];
  Object.assign(g, { melds: [], opened: Array(g.n).fill(false), turn: nextActive(g, g.dealer), phase: 'draw', mustUse: null,
                     state: 'play', result: null, lastAct: null, mid: 0, justTook: null, reshuffles: 0 });
}
function takeStock(g) {
  if (!g.stock.length) {
    if (++g.reshuffles > 3) return null;   // protezione contro mani infinite
    const top = g.discard.pop(); g.stock = require('./common').shuffle(g.discard); g.discard = top ? [top] : [];
  }
  return g.stock.shift();
}
function endHand(ctx, g, winner) {
  const pen = g.hands.map((h, s) => g.out[s] || s === winner ? 0 : !g.opened[s] ? 100 : h.reduce((a, c) => a + handVal(c), 0));
  pen.forEach((p, s) => { g.totals[s] += p; });
  const newly = [];
  for (let s = 0; s < g.n; s++) if (!g.out[s] && g.totals[s] >= MAX) { g.out[s] = true; newly.push(s); ctx.log('l.elim', { n: ctx.name(s) }); }
  g.result = { winner, pen, totals: g.totals.slice(), out: g.out.slice() };
  const alive = [...Array(g.n).keys()].filter(s => !g.out[s]);
  if (alive.length <= 1) {
    const w = alive.length ? alive[0] : g.totals.indexOf(Math.min(...g.totals));
    g.state = 'matchEnd'; g.result.champ = w; ctx.winSeat(w); ctx.log('l.champ', { n: ctx.name(w) });
  } else { g.state = 'handEnd'; if (winner !== null) ctx.log('l.closed', { n: ctx.name(winner) }); }
}
function removeCards(g, s, cards) { g.hands[s] = g.hands[s].filter(c => !cards.includes(c)); }
function ownAll(g, s, cards) { return Array.isArray(cards) && cards.length && new Set(cards).size === cards.length && cards.every(c => g.hands[s].includes(c)); }

module.exports = {
  id: 'scala40', seats: [2, 3, 4, 5, 6], teams: false, opts: [], CFG,
  create(ctx, n, o, prev) { const g = { n, dealer: prev ? (prev.dealer + 1) % n : rnd(n), totals: Array(n).fill(0), out: Array(n).fill(false) }; newHand(g); return g; },
  nextHand(ctx, g) { g.dealer = nextActive(g, g.dealer); newHand(g); },
  actors: g => g.state === 'play' ? [g.turn] : [],
  move(ctx, g, s, m) {
    if (g.state !== 'play') return 'e.wait';
    if (g.turn !== s) return 'e.turn';
    const act = (kind, extra) => { g.lastAct = Object.assign({ seat: s, kind, n: (g.lastAct ? g.lastAct.n : 0) + 1 }, extra); };
    if (m.t === 'draw') {
      if (g.phase !== 'draw') return 'e.drawn';
      if (m.from === 'discard') {
        if (!g.discard.length) return 'e.emptyPile';
        const c = g.discard.pop(); g.hands[s].push(c);
        if (!g.opened[s]) g.mustUse = c;
        g.justTook = c;
        act('takeDiscard', { card: c });
      } else {
        const c = takeStock(g); if (!c) { endHand(ctx, g, null); return null; }
        g.hands[s].push(c); act('draw');
      }
      g.phase = 'play'; return null;
    }
    if (g.phase !== 'play') return 'e.drawFirst';
    if (m.t === 'giveBack') {
      if (!g.mustUse || !g.hands[s].includes(g.mustUse)) return 'e.notNow';
      removeCards(g, s, [g.mustUse]); g.discard.push(g.mustUse); g.mustUse = null;
      g.justTook = null;
      const c = takeStock(g); if (!c) { endHand(ctx, g, null); return null; }
      g.hands[s].push(c); act('draw'); return null;
    }
    if (m.t === 'open') {
      if (g.opened[s]) return 'e.notNow';
      const ms = Array.isArray(m.melds) ? m.melds : [];
      const all = ms.flat();
      if (!ms.length || !ownAll(g, s, all)) return 'e.card';
      const an = ms.map(x => M.analyze(x, CFG));
      if (an.some(a => !a)) return 'e.meld';
      if (an.reduce((a, x) => a + x.value, 0) < 40) return 'e.open40';
      if (g.mustUse && !all.includes(g.mustUse)) return 'e.mustOpenDiscard';
      if (g.hands[s].length - all.length < 1) return 'e.keepOne';
      removeCards(g, s, all);
      an.forEach(a => g.melds.push({ id: ++g.mid, owner: s, type: a.type, cards: a.cards, wildRank: a.wildRank }));
      g.opened[s] = true; g.mustUse = null; act('open', { pts: an.reduce((a, x) => a + x.value, 0) });
      ctx.log('l.opened', { n: ctx.name(s) });
      return null;
    }
    if (m.t === 'meld' || m.t === 'attach') {
      if (!g.opened[s]) return 'e.notOpened';
      const cards = Array.isArray(m.cards) ? m.cards.map(String) : [];
      if (!ownAll(g, s, cards)) return 'e.card';
      if (g.hands[s].length - cards.length < 1) return 'e.keepOne';
      if (m.t === 'meld') {
        const a = M.analyze(cards, CFG); if (!a) return 'e.meld';
        g.melds.push({ id: ++g.mid, owner: s, type: a.type, cards: a.cards, wildRank: a.wildRank });
      } else {
        const t = g.melds.find(x => x.id === +m.to); if (!t) return 'e.attach';
        const a = M.analyze([...t.cards, ...cards], CFG); if (!a) return 'e.attach';
        Object.assign(t, { type: a.type, cards: a.cards, wildRank: a.wildRank });
      }
      removeCards(g, s, cards); act(m.t); return null;
    }
    if (m.t === 'discard') {
      const c = String(m.card);
      if (!g.hands[s].includes(c)) return 'e.card';
      if (g.mustUse) return 'e.mustOpenDiscard';
      if (c === g.justTook && g.hands[s].length > 1) return 'e.sameCard';
      g.justTook = null;
      removeCards(g, s, [c]); g.discard.push(c); act('discard', { card: c });
      if (!g.hands[s].length) { endHand(ctx, g, s); return null; }
      g.turn = nextActive(g, s); g.phase = 'draw'; return null;
    }
    return 'e.unknown';
  },
  view(g, seat) {
    return { turn: g.turn, phase: g.phase, state: g.state, melds: g.melds, top: g.discard[g.discard.length - 1] || null, discN: g.discard.length,
             stockN: g.stock.length, hands: g.hands.map((h, s) => s === seat ? h : h.length), opened: g.opened, totals: g.totals, out: g.out,
             mustUse: seat === g.turn ? g.mustUse : null, justTook: seat === g.turn ? g.justTook : null, result: g.result, lastAct: g.lastAct, max: MAX };
  },
  bot(g, s) {
    const h = g.hands[s], top = g.discard[g.discard.length - 1];
    const sumV = ms => ms.reduce((a, x) => a + M.analyze(x, CFG).value, 0);
    if (g.phase === 'draw') {
      if (top) {
        if (!g.opened[s]) {
          const ms = M.findMelds([...h, top], CFG);
          if (ms.flat().includes(top) && sumV(ms) >= 40 && h.length + 1 - ms.flat().length >= 1) return { t: 'draw', from: 'discard' };
        } else if (M.findAttach([top], g.melds, CFG, false) || M.findMelds([...h, top], CFG).some(x => x.includes(top))) return { t: 'draw', from: 'discard' };
      }
      return { t: 'draw', from: 'stock' };
    }
    if (!g.opened[s]) {
      let ms = M.findMelds(h, CFG);
      while (ms.length && h.length - ms.flat().length < 1) { ms.sort((a, b) => M.analyze(b, CFG).value - M.analyze(a, CFG).value); ms.pop(); }
      if (ms.length && sumV(ms) >= 40 && (!g.mustUse || ms.flat().includes(g.mustUse))) return { t: 'open', melds: ms };
      if (g.mustUse) return { t: 'giveBack' };
    } else {
      const ms = M.findMelds(h, CFG).filter(x => h.length - x.length >= 1);
      if (ms.length) return { t: 'meld', cards: ms[0] };
      if (h.length > 1) { const at = M.findAttach(h, g.melds, CFG, h.length <= 3); if (at) return { t: 'attach', cards: at.cards, to: at.to }; }
    }
    const stuckWild = c => M.isWild(c, CFG) && h.length <= 2 && !g.melds.some(x => M.analyze([...x.cards, c], CFG)) ? 2000 : 0;
    const cand = h.filter(c => c !== g.justTook || h.length === 1);
    const pick = cand.sort((a, b) => (M.uselessness(b, h, CFG, handVal) + stuckWild(b)) - (M.uselessness(a, h, CFG, handVal) + stuckWild(a)))[0];
    return { t: 'discard', card: pick };
  }
};
