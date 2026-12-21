'use strict';
/* 🃏 Briscola & Scopa online – server senza dipendenze esterne (solo Node.js 18+).
   Stanze con codice, chat, giocatori computer, tempo reale via Server-Sent Events con riserva a polling.
   Il server decide tutto: le carte degli altri non arrivano mai al tuo telefono. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MAX_PEOPLE = 10;                                   // giocatori + spettatori
const BOT_DELAY = +process.env.BOT_DELAY || 1100;        // ms prima che il computer giochi
const TRICK_PAUSE = +process.env.TRICK_PAUSE || 1600;    // ms per vedere la presa della briscola
const BOT_NAMES = ['Tito', 'Gina', 'Nando', 'Rina', 'Ugo', 'Pina'];

/* ===================== UTILITÀ ===================== */
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const uid = () => crypto.randomBytes(8).toString('hex');
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanName = s => clean(s, 14).replace(/[&"']/g, '');

/* ===================== MAZZO ITALIANO (40 carte) =====================
   Carta = stringa: seme + valore. Semi: D=denari C=coppe S=spade B=bastoni. Valori 1..10 (8 Fante, 9 Cavallo, 10 Re). */
const SUITS = ['D', 'C', 'S', 'B'];
const SUIT_NAME = { D: 'denari', C: 'coppe', S: 'spade', B: 'bastoni' };
const VAL_NAME = { 1: 'Asso', 8: 'Fante', 9: 'Cavallo', 10: 'Re' };
const suit = c => c[0];
const val = c => +c.slice(1);
const cardName = c => `${VAL_NAME[val(c)] || val(c)} di ${SUIT_NAME[suit(c)]}`;
function newDeck() { const d = []; for (const s of SUITS) for (let v = 1; v <= 10; v++) d.push(s + v); return shuffle(d); }

/* ===================== STANZE ===================== */
const rooms = new Map();
function createRoom() {
  let code;
  do { code = Array.from({ length: 4 }, () => ALPHABET[rnd(ALPHABET.length)]).join(''); } while (rooms.has(code));
  const room = { code, hostId: null, players: [], bots: {}, botN: 0, seats: [null, null], mode: 2, gameType: 'briscola', target: 11,
                 phase: 'lobby', game: null, timers: [], botT: null, chat: [], chatN: 0, wins: [0, 0, 0, 0], totals: [0, 0], dealer: 0,
                 hTotals: [0, 0, 0, 0], hTarget: 100, handNo: 0, lastActive: Date.now() };
  rooms.set(code, room);
  return room;
}
function addPlayer(room, name) {
  let n = name, i = 2;
  const taken = () => room.players.some(p => p.name.toLowerCase() === n.toLowerCase()) || Object.values(room.bots).some(b => b.name.toLowerCase() === n.toLowerCase());
  while (taken()) n = name.slice(0, 12) + ' ' + i++;
  const p = { id: uid(), token: uid() + uid(), name: n, online: false, res: null, poll: null, offlineTimer: null, lastChat: 0 };
  room.players.push(p);
  return p;
}
const isBot = id => typeof id === 'string' && id.startsWith('bot');
const byId = (room, id) => room.players.find(p => p.id === id);
const nameOf = (room, id) => isBot(id) ? (room.bots[id] ? room.bots[id].name : 'CPU') : (byId(room, id) || { name: '—' }).name;
const teamOf = (n, seat) => n === 4 ? seat % 2 : seat;
const teamName = (room, t) => {
  const n = room.mode;
  const ids = n === 4 ? [room.seats[t], room.seats[t + 2]] : [room.seats[t]];
  return ids.map(id => nameOf(room, id)).join(' & ');
};
function sys(room, t) { room.chat.push({ sys: true, t, ts: Date.now() }); room.chatN++; if (room.chat.length > 120) room.chat = room.chat.slice(-100); }

function addTimer(room, fn, ms) {
  const t = setTimeout(() => {
    room.timers = room.timers.filter(x => x !== t);
    try { fn(); } catch (e) { console.error(e); }
    broadcast(room); botCheck(room);
  }, ms);
  room.timers.push(t);
}
function clearTimers(room) { room.timers.forEach(clearTimeout); room.timers = []; if (room.botT) { clearTimeout(room.botT); room.botT = null; } }

/* ===================== BRISCOLA ===================== */
const BR_PTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 };
const BR_RANK = { 1: 10, 3: 9, 10: 8, 9: 7, 8: 6, 7: 5, 6: 4, 5: 3, 4: 2, 2: 1 };
const brPts = c => BR_PTS[val(c)] || 0;
function brBeats(a, b, trump) {           // la carta a batte la carta b (b giocata prima)?
  if (suit(a) === suit(b)) return BR_RANK[val(a)] > BR_RANK[val(b)];
  return suit(a) === trump;
}
function brTrickWinner(g) {
  let best = g.table[0];
  for (const e of g.table.slice(1)) if (brBeats(e.card, best.card, suit(g.briscola))) best = e;
  return best.seat;
}
function brStart(room) {
  const n = room.mode, deck = newDeck(), first = (room.dealer + 1) % n;
  const hands = Array.from({ length: n }, () => []);
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) hands[(first + i) % n].push(deck.shift());
  room.game = { type: 'briscola', n, deck, briscola: deck[deck.length - 1], hands, table: [], turn: first, pts: [0, 0], taken: [0, 0],
                state: 'play', trickWin: null, last: null, result: null };
}
function brPlay(room, seat, card) {
  const g = room.game;
  g.hands[seat] = g.hands[seat].filter(c => c !== card);
  g.table.push({ seat, card });
  if (g.table.length < g.n) { g.turn = (seat + 1) % g.n; return; }
  g.state = 'trick'; g.trickWin = brTrickWinner(g);
  addTimer(room, () => brCollect(room), TRICK_PAUSE);
}
function brCollect(room) {
  const g = room.game;
  if (!g || g.state !== 'trick') return;
  const w = g.trickWin, t = teamOf(g.n, w);
  g.pts[t] += g.table.reduce((s, e) => s + brPts(e.card), 0);
  g.taken[t] += g.table.length;
  g.last = { cards: g.table, winner: w };
  g.table = []; g.trickWin = null;
  for (let k = 0; k < g.n; k++) { const s = (w + k) % g.n; if (g.deck.length) g.hands[s].push(g.deck.shift()); }
  g.turn = w;
  if (g.hands.every(h => !h.length)) {
    g.state = 'end';
    const [a, b] = g.pts;
    const winner = a > b ? 0 : b > a ? 1 : null;
    g.result = { pts: g.pts.slice(), winner };
    if (winner !== null) { room.wins[winner]++; sys(room, `🏆 ${teamName(room, winner)} vince la partita ${Math.max(a, b)} a ${Math.min(a, b)}!`); }
    else sys(room, '🤝 Pareggio 60 a 60!');
  } else g.state = 'play';
}

/* ===================== SCOPA ===================== */
const PRIM = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 };
function scOptions(card, table) {
  const v = val(card);
  const same = table.filter(c => val(c) === v);
  if (same.length) return same.map(c => [c]);                // presa diretta obbligatoria se c'è la carta uguale
  const out = [], n = Math.min(table.length, 14);
  for (let m = 1; m < (1 << n); m++) {
    if ((m & (m - 1)) === 0) continue;                         // almeno 2 carte
    let s = 0; const pick = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) { s += val(table[i]); pick.push(table[i]); if (s > v) break; }
    if (s === v) out.push(pick);
  }
  return out;
}
function scStart(room) {
  const n = room.mode, first = (room.dealer + 1) % n;
  let deck, table;
  do { deck = newDeck(); table = deck.splice(0, 4); } while (table.filter(c => val(c) === 10).length >= 3);   // 3 o 4 re in tavola: si rimescola
  const hands = Array.from({ length: n }, () => []);
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) hands[(first + i) % n].push(deck.shift());
  room.game = { type: 'scopa', n, deck, table, hands, caps: [[], []], scope: [0, 0], lastCap: null, turn: first, first, state: 'play', last: null, result: null, deals: 1 };
}
function primiera(cards) {
  let tot = 0;
  for (const s of SUITS) { const vs = cards.filter(c => suit(c) === s).map(c => PRIM[val(c)]); if (!vs.length) return 0; tot += Math.max(...vs); }
  return tot;
}
function scScore(room) {
  const g = room.game, c = g.caps;
  const cmp = (a, b) => a > b ? 0 : b > a ? 1 : null;
  const cards = [c[0].length, c[1].length];
  const denari = [c[0].filter(x => suit(x) === 'D').length, c[1].filter(x => suit(x) === 'D').length];
  const sette = c[0].includes('D7') ? 0 : c[1].includes('D7') ? 1 : null;
  const prim = [primiera(c[0]), primiera(c[1])];
  const res = { cards, denari, sette, prim, scope: g.scope.slice(), w: { cards: cmp(...cards), denari: cmp(...denari), sette, prim: cmp(...prim) } };
  res.pts = [0, 1].map(t => g.scope[t] + ['cards', 'denari', 'sette', 'prim'].filter(k => res.w[k] === t).length);
  room.totals[0] += res.pts[0]; room.totals[1] += res.pts[1];
  res.totals = room.totals.slice();
  g.result = res;
  const [A, B] = room.totals;
  if (Math.max(A, B) >= room.target && A !== B) {
    const w = A > B ? 0 : 1;
    g.state = 'matchEnd'; res.winner = w; room.wins[w]++;
    sys(room, `🏆 ${teamName(room, w)} vince a scopa ${Math.max(A, B)} a ${Math.min(A, B)}!`);
  } else { g.state = 'handEnd'; sys(room, `📊 Fine smazzata: ${room.totals[0]} – ${room.totals[1]}`); }
}
function scPlay(room, seat, card, take) {
  const g = room.game, t = teamOf(g.n, seat);
  const opts = scOptions(card, g.table);
  let chosen = null;
  if (opts.length) {
    const key = a => a.slice().sort().join(',');
    if (Array.isArray(take) && take.length) chosen = opts.find(o => key(o) === key(take));
    if (!chosen && opts.length === 1) chosen = opts[0];
    if (!chosen) {   // più prese possibili ma scelta non valida: si preferisce quella col settebello, poi la più lunga
      chosen = opts.slice().sort((a, b) => (b.includes('D7') - a.includes('D7')) || (b.length - a.length))[0];
    }
  }
  g.hands[seat] = g.hands[seat].filter(c => c !== card);
  const lastOfAll = !g.deck.length && g.hands.every(h => !h.length);
  if (chosen) {
    g.table = g.table.filter(c => !chosen.includes(c));
    g.caps[t].push(card, ...chosen);
    g.lastCap = t;
    const scopa = !g.table.length && !lastOfAll;
    if (scopa) g.scope[t]++;
    g.last = { seat, card, take: chosen, scopa, n: (g.last ? g.last.n : 0) + 1 };
  } else {
    g.table.push(card);
    g.last = { seat, card, take: [], scopa: false, n: (g.last ? g.last.n : 0) + 1 };
  }
  if (g.hands.every(h => !h.length)) {
    if (g.deck.length) {
      for (let k = 0; k < 3; k++) for (let i = 0; i < g.n; i++) g.hands[(g.first + i) % g.n].push(g.deck.shift());
      g.deals++;
    } else {
      if (g.table.length && g.lastCap !== null) { g.caps[g.lastCap].push(...g.table); g.last.rest = { team: g.lastCap, cards: g.table }; g.table = []; }
      return scScore(room);
    }
  }
  g.turn = (seat + 1) % g.n;
}


/* ===================== HEARTS (Cuori) =====================
   Mazzo francese da 52: carte = seme minuscolo + valore 2..14 (11 J, 12 Q, 13 K, 14 A). c=fiori d=quadri s=picche h=cuori */
const H_SUITS = ['c', 'd', 's', 'h'];
const hSuit = c => c[0], hVal = c => +c.slice(1);
const hPts = c => hSuit(c) === 'h' ? 1 : c === 's12' ? 13 : 0;
const PASS_DIR = ['left', 'right', 'across', 'none'];
function hSort(h) { return h.sort((a, b) => H_SUITS.indexOf(hSuit(a)) - H_SUITS.indexOf(hSuit(b)) || hVal(a) - hVal(b)); }
function hDeck() { const d = []; for (const s of H_SUITS) for (let v = 2; v <= 14; v++) d.push(s + v); return shuffle(d); }
const hTarget = (seat, dir) => dir === 'left' ? (seat + 1) % 4 : dir === 'right' ? (seat + 3) % 4 : (seat + 2) % 4;
function hBegin(g) { g.state = 'play'; g.turn = g.hands.findIndex(h => h.includes('c2')); }
function hStart(room) {
  const deck = hDeck();
  const hands = [0, 1, 2, 3].map(i => hSort(deck.slice(i * 13, i * 13 + 13)));
  const dir = PASS_DIR[room.handNo % 4]; room.handNo++;
  room.game = { type: 'hearts', n: 4, hands, dir, passed: {}, got: null, table: [], turn: null, state: 'pass', broken: false,
                taken: [0, 0, 0, 0], tricks: 0, trickWin: null, last: null, result: null, handNo: room.handNo };
  if (dir === 'none') hBegin(room.game);
}
function hPass(room, seat, cards) {
  const g = room.game;
  g.passed[seat] = cards;
  g.hands[seat] = g.hands[seat].filter(c => !cards.includes(c));
  if (Object.keys(g.passed).length < 4) return;
  g.got = {};
  for (let s = 0; s < 4; s++) { const t = hTarget(s, g.dir); g.hands[t].push(...g.passed[s]); g.got[t] = g.passed[s]; }
  g.hands.forEach(hSort);
  hBegin(g);
}
function hLegal(g, seat) {
  const h = g.hands[seat], first = g.tricks === 0;
  if (!g.table.length) {
    if (first) return h.includes('c2') ? ['c2'] : h;
    if (!g.broken) { const nh = h.filter(c => hSuit(c) !== 'h'); if (nh.length) return nh; }
    return h;
  }
  const lead = hSuit(g.table[0].card), fol = h.filter(c => hSuit(c) === lead);
  if (fol.length) return fol;
  if (first) { const safe = h.filter(c => hPts(c) === 0); if (safe.length) return safe; }
  return h;
}
function hWhyNot(g, seat, card) {
  if (!g.table.length && g.tricks === 0) return 'Il primo giro si apre con il 2 di fiori ♣';
  if (!g.table.length) return 'I cuori non sono ancora rotti 💔: apri con un altro seme';
  if (g.hands[seat].some(c => hSuit(c) === hSuit(g.table[0].card))) return 'Devi rispondere al seme giocato';
  return 'Al primo giro non si possono dare punti (cuori o donna di picche)';
}
function hPlay(room, seat, card) {
  const g = room.game;
  g.hands[seat] = g.hands[seat].filter(c => c !== card);
  g.table.push({ seat, card });
  if (hSuit(card) === 'h') g.broken = true;
  if (g.table.length < 4) { g.turn = (seat + 1) % 4; return; }
  const lead = hSuit(g.table[0].card);
  g.trickWin = g.table.filter(e => hSuit(e.card) === lead).sort((a, b) => hVal(b.card) - hVal(a.card))[0].seat;
  g.state = 'trick';
  addTimer(room, () => hCollect(room), TRICK_PAUSE);
}
function hCollect(room) {
  const g = room.game;
  if (!g || g.state !== 'trick') return;
  const w = g.trickWin, pts = g.table.reduce((s, e) => s + hPts(e.card), 0);
  g.taken[w] += pts;
  g.last = { cards: g.table, winner: w, pts };
  g.table = []; g.trickWin = null; g.tricks++; g.turn = w;
  if (g.tricks === 13) hScore(room); else g.state = 'play';
}
function hScore(room) {
  const g = room.game, t = g.taken.slice();
  const moon = t.findIndex(x => x === 26);
  const add = moon >= 0 ? t.map((x, i) => i === moon ? 0 : 26) : t;
  add.forEach((x, i) => { room.hTotals[i] += x; });
  const res = { taken: t, add, moon, totals: room.hTotals.slice() };
  if (moon >= 0) sys(room, `🌙 ${nameOf(room, room.seats[moon])} ha fatto CAPPOTTO: 26 punti a tutti gli altri!`);
  if (Math.max(...room.hTotals) >= room.hTarget) {
    const min = Math.min(...room.hTotals);
    res.winners = [0, 1, 2, 3].filter(i => room.hTotals[i] === min);
    res.winners.forEach(i => room.wins[i]++);
    g.state = 'matchEnd';
    sys(room, `🏆 Vince ${res.winners.map(i => nameOf(room, room.seats[i])).join(' e ')} con ${min} punti!`);
  } else { g.state = 'handEnd'; sys(room, `📊 Fine mano: ${room.hTotals.join(' · ')}`); }
  g.result = res;
}
function botHeartsPass(g, seat) {
  const h = g.hands[seat], sp = h.filter(c => hSuit(c) === 's').length;
  const len = s => h.filter(x => hSuit(x) === s).length;
  const w = c => c === 's12' ? 300 : (hSuit(c) === 's' && hVal(c) > 12 && sp < 5) ? 250 : hSuit(c) === 'h' ? 40 + hVal(c) * 4 : hVal(c) * 3 + (len(hSuit(c)) <= 2 ? 15 : 0);
  return h.slice().sort((a, b) => w(b) - w(a)).slice(0, 3);
}
function botHearts(g, seat) {
  const L = hLegal(g, seat);
  if (L.length === 1) return L[0];
  const asc = L.slice().sort((a, b) => hVal(a) - hVal(b));
  if (!g.table.length) {
    const safe = asc.filter(c => hSuit(c) !== 'h' && c !== 's12' && !(hSuit(c) === 's' && hVal(c) > 12));
    return safe[0] || asc[0];
  }
  const lead = hSuit(g.table[0].card);
  const top = Math.max(...g.table.filter(e => hSuit(e.card) === lead).map(e => hVal(e.card)));
  const pts = g.table.reduce((s, e) => s + hPts(e.card), 0);
  if (hSuit(L[0]) === lead) {
    const under = asc.filter(c => hVal(c) < top);
    if (under.length) return under[under.length - 1];
    if (g.table.length === 3 && pts === 0) { const hi = asc.filter(c => c !== 's12'); return hi[hi.length - 1] || asc[asc.length - 1]; }
    return asc.find(c => c !== 's12') || asc[0];
  }
  if (L.includes('s12')) return 's12';
  const hs = asc.filter(c => hSuit(c) === 'h');
  if (hs.length) return hs[hs.length - 1];
  return asc[asc.length - 1];
}

/* ===================== COMPUTER ===================== */
function botBriscola(g, seat) {
  const hand = g.hands[seat], trump = suit(g.briscola);
  const cheap = c => brPts(c) * 10 + BR_RANK[val(c)] + (suit(c) === trump ? 100 : 0);
  const byCheap = hand.slice().sort((a, b) => cheap(a) - cheap(b));
  if (!g.table.length) return byCheap[0];
  let best = g.table[0];
  for (const e of g.table.slice(1)) if (brBeats(e.card, best.card, trump)) best = e;
  const onTable = g.table.reduce((s, e) => s + brPts(e.card), 0);
  if (g.n === 4 && teamOf(4, best.seat) === teamOf(4, seat)) {           // vince il compagno: carica punti
    const load = hand.filter(c => suit(c) !== trump).sort((a, b) => brPts(b) - brPts(a))[0];
    return load && (g.table.length === 3 || brPts(load) <= 4) ? load : byCheap[0];
  }
  const winners = hand.filter(c => brBeats(c, best.card, trump)).sort((a, b) => cheap(a) - cheap(b));
  if (winners.length) {
    const w = winners[0];
    if (suit(w) !== trump || onTable >= 4 || g.table.length === g.n - 1 && onTable >= 2) return w;
  }
  return byCheap[0];
}
function botScopa(g, seat) {
  const hand = g.hands[seat];
  let best = null;
  for (const card of hand) for (const take of scOptions(card, g.table)) {
    const all = [card, ...take], left = g.table.length - take.length;
    const sc = (left === 0 ? 100 : 0) + (all.includes('D7') ? 60 : 0) + all.filter(c => suit(c) === 'D').length * 6
             + all.filter(c => val(c) === 7).length * 8 + all.filter(c => val(c) === 6).length * 3 + all.length * 2;
    if (!best || sc > best.sc) best = { card, take, sc };
  }
  if (best) return best;
  const risk = c => {                                   // scarta la carta meno preziosa che non regala una scopa facile
    const sum = g.table.reduce((s, x) => s + val(x), 0) + val(c);
    return (suit(c) === 'D' ? 6 : 0) + (val(c) === 7 ? 10 : 0) + (val(c) === 6 ? 3 : 0) + (sum <= 10 ? 8 : 0) - val(c) * 0.3;
  };
  return { card: hand.slice().sort((a, b) => risk(a) - risk(b))[0], take: [] };
}
function doPlay(room, seat, card, take) {
  const g = room.game;
  if (g.type === 'briscola') brPlay(room, seat, card); else if (g.type === 'hearts') hPlay(room, seat, card); else scPlay(room, seat, card, take);
}
function botMove(g, seat) {
  if (g.type === 'briscola') return { card: botBriscola(g, seat), take: [] };
  if (g.type === 'hearts') return { card: botHearts(g, seat), take: [] };
  return botScopa(g, seat);
}
function botCheck(room) {
  const g = room.game;
  if (g && g.type === 'hearts' && g.state === 'pass' && !room.botT && room.phase === 'play') {
    const bs = [0, 1, 2, 3].filter(s => isBot(room.seats[s]) && !g.passed[s]);
    if (bs.length) room.botT = setTimeout(() => {
      room.botT = null;
      if (room.game !== g || g.state !== 'pass') return;
      for (const s of bs) if (!g.passed[s]) hPass(room, s, botHeartsPass(g, s));
      broadcast(room); botCheck(room);
    }, BOT_DELAY);
    return;
  }
  if (!g || g.state !== 'play' || room.botT || room.phase !== 'play') return;
  const id = room.seats[g.turn];
  if (!isBot(id)) return;
  room.botT = setTimeout(() => {
    room.botT = null;
    if (room.game !== g || g.state !== 'play' || room.seats[g.turn] !== id) return;
    const m = botMove(g, g.turn);
    doPlay(room, g.turn, m.card, m.take);
    broadcast(room); botCheck(room);
  }, BOT_DELAY);
}

/* ===================== VISTE ===================== */
function gameView(room, p) {
  const g = room.game;
  if (!g) return null;
  const mySeat = room.seats.indexOf(p.id);
  const v = { type: g.type, n: g.n, mySeat, turn: g.turn, state: g.state, table: g.table, last: g.last, result: g.result,
              hands: g.hands.map((h, s) => s === mySeat ? h : h.length), deckN: g.deck ? g.deck.length : 0 };
  if (g.type === 'briscola') {
    v.briscola = g.briscola; v.trickWin = g.trickWin; v.taken = g.taken;
    v.pts = g.state === 'end' ? g.pts : null;
  } else if (g.type === 'hearts') {
    v.deckN = 0; v.dir = g.dir; v.passed = Object.keys(g.passed).map(Number); v.myPassed = mySeat >= 0 && !!g.passed[mySeat];
    v.got = g.got && mySeat >= 0 ? g.got[mySeat] : null; v.broken = g.broken; v.taken = g.taken; v.tricks = g.tricks;
    v.trickWin = g.trickWin; v.handNo = g.handNo;
    v.legal = mySeat >= 0 && g.state === 'play' && g.turn === mySeat ? hLegal(g, mySeat) : [];
  } else {
    v.caps = g.caps.map(c => c.length); v.scope = g.scope; v.deals = g.deals;
    v.capD = g.caps.map(c => c.filter(x => suit(x) === 'D').length);
  }
  return v;
}
function viewFor(room, p) {
  return {
    code: room.code, you: p.id, host: room.hostId, phase: room.phase, mode: room.mode, gameType: room.gameType, target: room.target,
    players: room.players.map(x => ({ id: x.id, name: x.name, online: x.online })),
    bots: room.bots, seats: room.seats, wins: room.wins, totals: room.totals, hTotals: room.hTotals, hTarget: room.hTarget,
    chat: room.chat.slice(-60), chatN: room.chatN,
    game: room.phase === 'play' ? gameView(room, p) : null
  };
}
function send1(room, p) { if (!p.res) return; try { p.res.write('data: ' + JSON.stringify(viewFor(room, p)) + '\n\n'); } catch (e) {} }
function broadcast(room) { room.lastActive = Date.now(); room.players.forEach(p => send1(room, p)); }

/* ===================== AZIONI ===================== */
function backToLobby(room) { clearTimers(room); room.phase = 'lobby'; room.game = null; }
function unseat(room, id) { room.seats = room.seats.map(s => s === id ? null : s); }
function startGame(room) {
  clearTimers(room);
  room.phase = 'play';
  if (room.gameType === 'briscola') brStart(room); else if (room.gameType === 'hearts') hStart(room); else scStart(room);
}

function handleAction(room, pl, b) {
  const host = room.hostId === pl.id;
  const g = room.game;
  switch (b.type) {
    case 'chat': {
      const t = clean(b.text, 200);
      if (!t) return null;
      if (Date.now() - pl.lastChat < 400) return 'Piano, piano! 😄';
      pl.lastChat = Date.now();
      room.chat.push({ id: pl.id, n: pl.name, t, ts: Date.now() }); room.chatN++;
      if (room.chat.length > 120) room.chat = room.chat.slice(-100);
      break;
    }
    case 'sit': {
      if (room.phase !== 'lobby') return 'Partita in corso';
      const s = parseInt(b.seat, 10);
      if (!(s >= 0 && s < room.mode)) return 'Posto non valido';
      if (room.seats[s]) return 'Posto occupato';
      unseat(room, pl.id); room.seats[s] = pl.id;
      break;
    }
    case 'stand': if (room.phase !== 'lobby') return 'Partita in corso'; unseat(room, pl.id); break;
    case 'settings': {
      if (!host) return 'Solo chi ha creato la stanza può cambiare le impostazioni';
      if (room.phase !== 'lobby') return 'Partita in corso';
      if (['briscola', 'scopa', 'hearts'].includes(b.gameType)) {
        if (b.gameType !== room.gameType) { room.wins = [0, 0, 0, 0]; room.totals = [0, 0]; room.hTotals = [0, 0, 0, 0]; }
        room.gameType = b.gameType;
        if (b.gameType === 'hearts') b.mode = 4;
      }
      if (+b.htarget === 50 || +b.htarget === 100) room.hTarget = +b.htarget;
      if ((+b.mode === 2 || +b.mode === 4) && !(room.gameType === 'hearts' && +b.mode === 2)) {
        const m = +b.mode;
        if (m !== room.mode) {
          const kept = room.seats.filter(Boolean);
          room.seats = Array(m).fill(null);
          kept.slice(0, m).forEach((id, i) => { room.seats[i] = id; });
          kept.slice(m).forEach(id => { if (isBot(id)) delete room.bots[id]; });
          room.mode = m; room.wins = [0, 0, 0, 0]; room.totals = [0, 0];
        }
      }
      if (+b.target === 11 || +b.target === 21 || +b.target === 31) room.target = +b.target;
      break;
    }
    case 'bot': {
      if (!host) return 'Solo l\'host può aggiungere il computer';
      if (room.phase !== 'lobby') return 'Partita in corso';
      const s = parseInt(b.seat, 10);
      if (!(s >= 0 && s < room.mode) || room.seats[s]) return 'Posto non disponibile';
      const id = 'bot' + (++room.botN);
      const used = Object.values(room.bots).map(x => x.name);
      room.bots[id] = { name: '🤖 ' + (BOT_NAMES.find(n => !used.includes('🤖 ' + n)) || 'CPU ' + room.botN) };
      room.seats[s] = id;
      break;
    }
    case 'free': {
      if (!host) return 'Solo l\'host può liberare i posti';
      if (room.phase !== 'lobby') return 'Partita in corso';
      const s = parseInt(b.seat, 10), id = room.seats[s];
      if (!id) return null;
      room.seats[s] = null; if (isBot(id)) delete room.bots[id];
      break;
    }
    case 'shuffle': {
      if (!host || room.phase !== 'lobby') return 'Non disponibile';
      room.seats = shuffle(room.seats); room.wins = [0, 0, 0, 0]; room.totals = [0, 0]; room.hTotals = [0, 0, 0, 0];
      break;
    }
    case 'start': {
      if (!host) return 'Solo chi ha creato la stanza può iniziare';
      if (room.phase !== 'lobby') return 'Partita già in corso';
      if (room.seats.some(s => !s)) return 'Tutti i posti devono essere occupati (anche dal computer 🤖)';
      room.totals = [0, 0]; room.hTotals = [0, 0, 0, 0]; room.handNo = 0;
      startGame(room);
      sys(room, `🃏 Inizia ${({ briscola: 'la briscola', scopa: 'la scopa', hearts: 'Hearts' })[room.gameType]}! Buona fortuna a tutti`);
      break;
    }
    case 'play': {
      if (room.phase !== 'play' || !g) return 'Nessuna partita in corso';
      if (g.state !== 'play') return 'Aspetta un attimo…';
      const seat = room.seats.indexOf(pl.id);
      if (seat < 0) return 'Stai guardando la partita 👀';
      if (g.turn !== seat) return 'Non è il tuo turno';
      const card = String(b.card || '');
      if (!g.hands[seat].includes(card)) return 'Carta non valida';
      if (g.type === 'hearts' && !hLegal(g, seat).includes(card)) return hWhyNot(g, seat, card);
      const take = Array.isArray(b.take) ? b.take.map(String) : [];
      doPlay(room, seat, card, take);
      break;
    }
    case 'pass': {
      if (!g || g.type !== 'hearts' || g.state !== 'pass') return 'Non è il momento di passare le carte';
      const seat = room.seats.indexOf(pl.id);
      if (seat < 0) return 'Stai guardando la partita 👀';
      if (g.passed[seat]) return 'Hai già passato le carte';
      const cards = Array.isArray(b.cards) ? [...new Set(b.cards.map(String))] : [];
      if (cards.length !== 3 || !cards.every(c => g.hands[seat].includes(c))) return 'Scegli esattamente 3 carte';
      hPass(room, seat, cards);
      break;
    }
    case 'proxy': {   // l'host fa giocare il computer al posto di chi è offline
      if (!host) return 'Solo l\'host può farlo';
      if (g && g.type === 'hearts' && g.state === 'pass') {
        const off = [0, 1, 2, 3].filter(s => !g.passed[s] && !isBot(room.seats[s]) && !(byId(room, room.seats[s]) || {}).online);
        if (!off.length) return 'Tutti i giocatori sono collegati';
        off.forEach(s => { if (g.state === 'pass') hPass(room, s, botHeartsPass(g, s)); });
        break;
      }
      if (!g || g.state !== 'play') return 'Non ora';
      const id = room.seats[g.turn], p = byId(room, id);
      if (!p || p.online) return 'Il giocatore è collegato';
      const m = botMove(g, g.turn);
      doPlay(room, g.turn, m.card, m.take);
      break;
    }
    case 'next': {
      if (!g) return 'Non ora';
      if (room.seats.indexOf(pl.id) < 0 && !host) return 'Solo chi gioca può proseguire';
      if (g.state === 'handEnd' && g.type === 'hearts') { hStart(room); sys(room, '🔄 Nuova mano'); }
      else if (g.state === 'handEnd') { room.dealer = (room.dealer + 1) % room.mode; scStart(room); sys(room, '🔄 Nuova smazzata'); }
      else if (g.state === 'end' || g.state === 'matchEnd') {
        room.dealer = (room.dealer + 1) % room.mode;
        if (g.state === 'matchEnd') { room.totals = [0, 0]; room.hTotals = [0, 0, 0, 0]; room.handNo = 0; }
        startGame(room); sys(room, '🔄 Nuova partita!');
      }
      else return 'La partita è in corso';
      break;
    }
    case 'lobby':
      if (!host) return 'Solo l\'host può farlo';
      backToLobby(room); sys(room, '🏠 Si torna alla stanza'); break;
    case 'leave': {
      room.players = room.players.filter(p => p.id !== pl.id);
      if (pl.res) { try { pl.res.end(); } catch (e) {} pl.res = null; }
      if (pl.offlineTimer) clearTimeout(pl.offlineTimer);
      if (!room.players.length) { clearTimers(room); rooms.delete(room.code); return null; }
      const wasSeated = room.seats.includes(pl.id);
      unseat(room, pl.id);
      if (room.hostId === pl.id) room.hostId = (room.players.find(p => p.online) || room.players[0]).id;
      sys(room, `👋 ${pl.name} è uscito`);
      if (wasSeated && room.phase === 'play') { backToLobby(room); sys(room, '⏸️ Partita interrotta: manca un giocatore'); }
      break;
    }
    default: return 'Azione sconosciuta';
  }
  broadcast(room); botCheck(room);
  return null;
}

/* ===================== HTTP ===================== */
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 20000) { reject(new Error('big')); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function findPlayer(code, token) {
  const room = rooms.get(String(code || '').toUpperCase());
  const pl = room && token && room.players.find(p => p.token === token);
  return pl ? { room, pl } : null;
}
function markOnline(pl) { if (pl.offlineTimer) { clearTimeout(pl.offlineTimer); pl.offlineTimer = null; } if (!pl.online) { pl.online = true; return true; } return false; }
function goneOffline(room, pl) {
  pl.online = false; broadcast(room);
  if (pl.offlineTimer) clearTimeout(pl.offlineTimer);
  pl.offlineTimer = setTimeout(() => {
    pl.offlineTimer = null;
    if (room.hostId === pl.id && !pl.online) { const n = room.players.find(x => x.online); if (n) { room.hostId = n.id; broadcast(room); } }
  }, 15000);
}
function handleEvents(req, res, url) {
  const f = findPlayer(url.searchParams.get('code'), url.searchParams.get('pid'));
  if (!f) { res.writeHead(404); return res.end(); }
  const { room, pl } = f;
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 2000\n\n');
  if (pl.res) { try { pl.res.end(); } catch (e) {} }
  pl.res = res; pl.poll = null; markOnline(pl);
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
  req.on('close', () => { clearInterval(ping); if (pl.res !== res) return; pl.res = null; goneOffline(room, pl); });
  broadcast(room);
}
function handleState(res, url) {
  const f = findPlayer(url.searchParams.get('code'), url.searchParams.get('pid'));
  if (!f) return json(res, 404, { error: 'Stanza non trovata' });
  f.pl.poll = Date.now();
  if (markOnline(f.pl)) broadcast(f.room);
  json(res, 200, viewFor(f.room, f.pl));
}
async function handleApi(pathname, b, res) {
  if (pathname === '/api/create') {
    const name = cleanName(b.name);
    if (!name) return json(res, 400, { error: 'Inserisci il tuo nome' });
    const room = createRoom(), p = addPlayer(room, name);
    room.hostId = p.id; room.seats[0] = p.id;
    if (b.gameType === 'scopa') room.gameType = 'scopa';
    sys(room, `🎉 ${p.name} ha creato la stanza`);
    return json(res, 200, { code: room.code, pid: p.token });
  }
  if (pathname === '/api/join') {
    const name = cleanName(b.name);
    if (!name) return json(res, 400, { error: 'Inserisci il tuo nome' });
    const room = rooms.get(String(b.code || '').toUpperCase().trim());
    if (!room) return json(res, 404, { error: 'Codice non valido' });
    if (room.players.length >= MAX_PEOPLE) return json(res, 400, { error: 'La stanza è piena' });
    const p = addPlayer(room, name);
    if (room.phase === 'lobby') { const free = room.seats.indexOf(null); if (free >= 0) room.seats[free] = p.id; }
    sys(room, `👋 ${p.name} è entrato${room.phase === 'play' ? ' (guarda la partita)' : ''}`);
    broadcast(room);
    return json(res, 200, { code: room.code, pid: p.token });
  }
  if (pathname === '/api/action') {
    const f = findPlayer(b.code, b.pid);
    if (!f) return json(res, 404, { error: 'Stanza non trovata' });
    const err = handleAction(f.room, f.pl, b);
    return err ? json(res, 400, { error: err }) : json(res, 200, { ok: true });
  }
  json(res, 404, { error: 'Non trovato' });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.wav': 'audio/wav' };
const AUDIO = ['.mp3', '.m4a', '.aac', '.ogg', '.wav'];
function serveStatic(pathname, res) {
  if (pathname === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (pathname === '/api/music') {   // elenco delle canzoni presenti in public/music
    fs.readdir(path.join(PUBLIC, 'music'), (err, files) => {
      const tracks = (err ? [] : files).filter(f => AUDIO.includes(path.extname(f).toLowerCase()))
        .sort((a, b) => a.localeCompare(b, 'it', { numeric: true }));
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
      res.end(JSON.stringify({ tracks }));
    });
    return;
  }
  let rel; try { rel = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Non trovato'); }
    const ext = path.extname(file).toLowerCase(), media = AUDIO.includes(ext);
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': media ? 'public, max-age=86400' : 'no-cache', 'Accept-Ranges': 'bytes' };
    // invio "a pezzi" (Range): necessario perché l'audio funzioni su iPhone e per spostarsi nella canzone
    const m = /^bytes=(\d*)-(\d*)$/.exec((res.req && res.req.headers.range) || '');
    if (m && (m[1] || m[2])) {
      const start = m[1] ? +m[1] : Math.max(0, st.size - +m[2]);
      const end = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
      if (start > end || start >= st.size) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/api/events') return handleEvents(req, res, url);
    if (req.method === 'GET' && url.pathname === '/api/state') return handleState(res, url);
    if (req.method === 'POST' && url.pathname.startsWith('/api/')) return await handleApi(url.pathname, await readBody(req), res);
    if (req.method === 'GET') return serveStatic(url.pathname, res);
    res.writeHead(405); res.end();
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 400, { error: 'Richiesta non valida' }); else res.end(); }
});
setInterval(() => {   // chi usa la modalità di riserva e non chiede lo stato da 8 secondi risulta offline
  const now = Date.now();
  for (const room of rooms.values()) for (const p of room.players) if (!p.res && p.poll && p.online && now - p.poll > 8000) goneOffline(room, p);
}, 4000).unref();
setInterval(() => {   // pulizia stanze abbandonate
  const now = Date.now();
  for (const [code, room] of rooms) {
    const idle = now - room.lastActive;
    if ((!room.players.some(p => p.online) && idle > 30 * 60 * 1000) || idle > 8 * 3600 * 1000) { clearTimers(room); rooms.delete(code); }
  }
}, 60 * 1000).unref();

if (require.main === module) {
  server.listen(PORT, '0.0.0.0', () => {
    console.log('🃏 Briscola & Scopa attivo sulla porta ' + PORT + ' → http://localhost:' + PORT);
    const nets = require('os').networkInterfaces();
    for (const k of Object.keys(nets)) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) console.log('   In casa: http://' + n.address + ':' + PORT);
  });
}
module.exports = { server, rooms, scOptions, primiera, brBeats, botScopa, botBriscola, hLegal, hTarget, botHearts, hScore, hStart };
