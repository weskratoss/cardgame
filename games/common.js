'use strict';
/* Funzioni comuni ai giochi */
const rnd = n => Math.floor(Math.random() * n);
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sum = a => a.reduce((x, y) => x + y, 0);
/* Carte napoletane: seme maiuscolo + valore 1..10 (D denari, C coppe, S spade, B bastoni) */
const IT_SUITS = ['D', 'C', 'S', 'B'];
const itSuit = c => c[0], itVal = c => +c.slice(1);
function italianDeck() { const d = []; for (const s of IT_SUITS) for (let v = 1; v <= 10; v++) d.push(s + v); return shuffle(d); }
/* deal: distribuisce k carte a testa partendo da "first" */
function deal(deck, n, k, first) { const h = Array.from({ length: n }, () => []); for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) h[(first + i) % n].push(deck.shift()); return h; }
const teamOf = (n, s, teams) => teams && n === 4 ? s % 2 : s;
module.exports = { rnd, shuffle, sum, IT_SUITS, itSuit, itVal, italianDeck, deal, teamOf };
