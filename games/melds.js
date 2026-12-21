'use strict';
/* Combinazioni per Scala 40 e Burraco. Carte: seme (c,d,s,h) + valore 1..13 + copia (a/b). Jolly: "j1a"... (seme j).
   cfg: { twosWild: i 2 fanno da matta (Burraco), distinctSuits: tris con semi diversi, max 4 (Scala 40) } */
const { shuffle } = require('./common');
const { suit, rank, isJoker, isWild, analyze } = require('../public/melds-shared.js');
const SO = 'cdsh';
function rummyDeck() {
  const d = [];
  for (const k of ['a', 'b']) { for (const s of SO) for (let r = 1; r <= 13; r++) d.push(s + r + k); d.push('j1' + k, 'j2' + k); }
  return shuffle(d);
}
/* Ricerca combinazioni per i computer */
function findMelds(hand, cfg) {
  const W = c => isWild(c, cfg);
  const pool = hand.filter(c => !W(c)), wilds = hand.filter(W);
  const cands = [];
  const byRank = {};
  pool.forEach(c => (byRank[rank(c)] = byRank[rank(c)] || []).push(c));
  for (const r in byRank) {
    let cs = byRank[r];
    if (cfg.distinctSuits) { const seen = new Set(); cs = cs.filter(c => !seen.has(suit(c)) && seen.add(suit(c))).slice(0, 4); }
    if (cs.length >= 3) cands.push(cs);
  }
  for (const s of SO) {
    const byR = {};
    pool.filter(c => suit(c) === s).forEach(c => { const r = rank(c); if (!byR[r]) byR[r] = c; if (r === 1 && !byR[14]) byR[14] = c; });
    let run = [];
    for (let r = 1; r <= 15; r++) {
      const c = byR[r];
      if (c && !run.includes(c)) run.push(c);
      else { if (run.length >= 3) cands.push(run.slice()); run = c && !run.includes(c) ? [c] : []; }
    }
  }
  cands.sort((a, b) => b.length - a.length);
  const used = new Set(), out = [];
  for (const m of cands) {
    const free = m.filter(c => !used.has(c));
    if (free.length >= 3 && analyze(free, cfg)) { out.push(free); free.forEach(c => used.add(c)); }
  }
  for (const w of wilds) {
    const rest = pool.filter(c => !used.has(c));
    let found = null;
    for (let i = 0; i < rest.length && !found; i++) for (let j = i + 1; j < rest.length && !found; j++) {
      const t = [rest[i], rest[j], w];
      if (analyze(t, cfg)) found = t;
    }
    if (found) { out.push(found); found.forEach(c => used.add(c)); }
  }
  return out;
}
function findAttach(hand, melds, cfg, allowWild = true) {
  const order = hand.slice().sort((a, b) => isWild(a, cfg) - isWild(b, cfg));
  for (const c of order) {
    if (!allowWild && isWild(c, cfg)) continue;
    for (const m of melds) if (analyze([...m.cards, c], cfg)) return { cards: [c], to: m.id };
  }
  return null;
}
/* Quanto una carta è "inutile": usata dai computer per scegliere lo scarto */
function uselessness(c, hand, cfg, valFn) {
  if (isWild(c, cfg)) return -1000;
  let near = 0;
  for (const x of hand) {
    if (x === c || isWild(x, cfg)) continue;
    if (rank(x) === rank(c) && (!cfg.distinctSuits || suit(x) !== suit(c))) near += 2;
    if (suit(x) === suit(c)) { const d = Math.abs(rank(x) - rank(c)); if (d === 1) near += 2; else if (d === 2) near += 1; else if (d === 12) near += 1; }
  }
  return valFn(c) - near * 8;
}
module.exports = { suit, rank, isJoker, isWild, rummyDeck, analyze, findMelds, findAttach, uselessness };
