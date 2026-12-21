/* Riconoscimento combinazioni (Scala 40 / Burraco) – usato sia dal server sia dal browser */
(function (root) {
  const suit = c => c[0], rank = c => parseInt(c.slice(1), 10), isJoker = c => c[0] === 'j';
  const SO = 'cdsh';
  const setVal = r => r === 1 ? 11 : r >= 11 ? 10 : r;
  const runVal = r => r === 1 ? 1 : r === 14 ? 11 : r >= 11 ? 10 : r;
  const isWild = (c, cfg) => isJoker(c) || (cfg.twosWild && rank(c) === 2);

  function trySet(cards, cfg) {
    const wild = cards.filter(c => isWild(c, cfg)), nat = cards.filter(c => !isWild(c, cfg));
    if (wild.length > 1 || nat.length < 2) return null;
    const r = rank(nat[0]);
    if (!nat.every(c => rank(c) === r)) return null;
    if (cfg.distinctSuits && (new Set(nat.map(suit)).size !== nat.length || cards.length > 4)) return null;
    return { type: 'set', rank: r, cards: [...nat.sort((a, b) => SO.indexOf(suit(a)) - SO.indexOf(suit(b))), ...wild],
             wild: wild[0] || null, wildRank: wild.length ? r : null, value: cards.length * setVal(r) };
  }
  function tryRun(cards, cfg) {
    const jok = cards.filter(isJoker), rest = cards.filter(c => !isJoker(c));
    const twos = cfg.twosWild ? rest.filter(c => rank(c) === 2) : [];
    const fixed = rest.filter(c => !twos.includes(c));
    const choices = [[], ...twos.map(t => [t])];
    let best = null;
    for (const natTwo of choices) {
      const nat = [...fixed, ...natTwo], wild = [...jok, ...twos.filter(t => !natTwo.includes(t))];
      if (wild.length > 1 || nat.length < 2) continue;
      const s = suit(nat[0]);
      if (!nat.every(c => suit(c) === s)) continue;
      for (const aceHigh of [false, true]) {
        const R = c => rank(c) === 1 && aceHigh ? 14 : rank(c);
        const rs = nat.map(R).sort((a, b) => a - b);
        if (new Set(rs).size !== rs.length) continue;
        const lo = rs[0], hi = rs[rs.length - 1], gaps = hi - lo + 1 - rs.length;
        if (gaps > wild.length) continue;
        let start = lo, end = hi;
        if (wild.length - gaps) { if (end < 14) end++; else if (start > 1) start--; else continue; }
        const byR = {}; nat.forEach(c => { byR[R(c)] = c; });
        const ordered = []; let wildRank = null, value = 0;
        for (let r = start; r <= end; r++) { if (byR[r]) ordered.push(byR[r]); else { ordered.push(wild[0]); wildRank = r; } value += runVal(r); }
        const cand = { type: 'run', suit: s, start, end, cards: ordered, wild: wild[0] || null, wildRank, value };
        if (!best || (best.wild && !cand.wild)) best = cand;
      }
    }
    return best;
  }
  function analyze(cards, cfg) {
    if (!Array.isArray(cards) || cards.length < 3 || new Set(cards).size !== cards.length) return null;
    return trySet(cards, cfg) || tryRun(cards, cfg);
  }
  const api = { suit, rank, isJoker, isWild, analyze, setVal, runVal };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MELDS = api;
})(this);
