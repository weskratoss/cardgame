'use strict';
/* Tavolo Verde – server di giochi di carte online. Node.js >= 18, nessuna dipendenza esterna. */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MUSIC = path.join(PUBLIC, 'music');
const GAMES = {};
for (const id of ['briscola', 'tressette', 'scopa', 'hearts', 'uno', 'scala40', 'burraco', 'lostcities']) GAMES[id] = require('./games/' + id);
const CATALOG = Object.values(GAMES).map(g => ({ id: g.id, seats: g.seats, teams: !!g.teams, opts: g.opts }));
const BOT_NAMES = ['Ada', 'Leo', 'Mia', 'Teo', 'Zoe', 'Ugo', 'Gea', 'Rio'];
const TRICK_PAUSE = 2400, BOT_DELAY = 1100;   // ritmo più calmo: la presa resta visibile e i computer "pensano"
const rooms = new Map();

/* ---------- utilità ---------- */
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c; do { c = Array.from({ length: 5 }, () => A[crypto.randomInt(A.length)]).join(''); } while (rooms.has(c)); return c; };
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
function body(req) { return new Promise(r => { let d = ''; req.on('data', x => { d += x; if (d.length > 2e5) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch { r({}); } }); }); }

/* ---------- stanze ---------- */
function makeRoom(hostId) {
  const code = newCode();
  const r = { code, hostId, players: new Map(), seats: [null, null], gameType: 'briscola', n: 2, opts: {}, phase: 'lobby', game: null,
              wins: [0, 0], chat: [], chatN: 0, rev: 0, timers: new Set(), botT: null, clients: new Set(), lastActive: Date.now() };
  rooms.set(code, r); return r;
}
const M = r => GAMES[r.gameType];
const isBot = x => x && x.bot;
const seatOf = (r, pid) => r.seats.findIndex(x => x && !x.bot && x.id === pid);
const online = (r, pid) => { const p = r.players.get(pid); return !!p && (p.conns > 0 || Date.now() - p.seen < 9000); };
function nameOf(r, s) { const x = r.seats[s]; if (!x) return '?'; return x.bot ? '🤖 ' + x.name : (r.players.get(x.id) || {}).name || '?'; }
const teamsOn = r => M(r).teams && r.n === 4;
function teamName(r, t) { return teamsOn(r) ? [t, t + 2].map(s => nameOf(r, s)).join(' & ') : nameOf(r, t); }
function sys(r, k, p) { r.chat.push({ n: ++r.chatN, sys: true, k, p: p || {} }); if (r.chat.length > 120) r.chat.shift(); }
function ctx(r) {
  return {
    pause: TRICK_PAUSE,
    later(fn, ms) { const g = r.game; const t = setTimeout(() => { r.timers.delete(t); if (r.game !== g) return; fn(); touch(r); }, ms); r.timers.add(t); },
    log: (k, p) => sys(r, k, p),
    name: s => nameOf(r, s),
    teamName: t => teamName(r, t),
    winSeat: s => { r.wins[s] = (r.wins[s] || 0) + 1; },
    winTeam: t => { if (teamsOn(r)) { r.wins[t]++; r.wins[t + 2]++; } else r.wins[t]++; }
  };
}
function clearTimers(r) { r.timers.forEach(clearTimeout); r.timers.clear(); if (r.botT) clearTimeout(r.botT); r.botT = null; }
function setGame(r, type, n) {
  const G = GAMES[type]; if (!G) return;
  r.gameType = type;
  r.n = G.seats.includes(n) ? n : G.seats.includes(r.n) ? r.n : G.seats[0];
  const old = r.seats; r.seats = Array(r.n).fill(null);
  old.filter(Boolean).filter(x => !x.bot).slice(0, r.n).forEach((x, i) => { r.seats[i] = x; });
  r.opts = {}; for (const o of G.opts) r.opts[o.id] = o.def;
  r.wins = Array(r.n).fill(0);
}
function startGame(r) {
  clearTimers(r);
  r.game = M(r).create(ctx(r), r.n, r.opts, null);
  r.phase = 'play';
  sys(r, 'l.start', { g: r.gameType });
}
function toLobby(r) { clearTimers(r); r.game = null; r.phase = 'lobby'; }

/* ---------- computer ---------- */
function botCheck(r) {
  if (r.phase !== 'play' || !r.game || r.botT) return;
  const G = M(r), g = r.game;
  const acts = G.actors(g).filter(s => isBot(r.seats[s]));
  if (!acts.length) return;
  r.botT = setTimeout(() => {
    r.botT = null;
    if (r.game !== g || r.phase !== 'play') return;
    for (const s of acts) {
      if (!G.actors(g).includes(s) || !isBot(r.seats[s])) continue;
      let err = 'e.bot';
      try { const m = G.bot(g, s); err = m ? G.move(ctx(r), g, s, m) : 'e.bot'; if (err) console.error('[bot]', r.gameType, s, err, JSON.stringify(m)); }
      catch (e) { console.error('[bot crash]', e); }
      if (err) emergency(r, g, s);
    }
    touch(r);
  }, G.botDelay || BOT_DELAY);
}
function emergency(r, g, s) {   // se un computer si incastra: prova una mossa semplice
  const G = M(r), c = ctx(r);
  const tries = [];
  const h = g.hands && g.hands[s];
  if (Array.isArray(h)) for (const card of h) tries.push({ t: 'play', card }, { t: 'discard', card });
  tries.push({ t: 'draw', from: 'stock' }, { t: 'draw', from: 'deck' }, { t: 'draw' }, { t: 'pass' }, { t: 'giveBack' });
  for (const m of tries) { if (!G.actors(g).includes(s)) return; if (!G.move(c, g, s, m)) return; }
}
function touch(r) { r.rev++; r.lastActive = Date.now(); broadcast(r); botCheck(r); }

/* ---------- vista per ogni giocatore ---------- */
function view(r, pid) {
  const mySeat = seatOf(r, pid), G = M(r);
  let g = null;
  if (r.game) { g = G.view(r.game, mySeat); g.actors = G.actors(r.game); }
  return {
    rev: r.rev, code: r.code, me: pid, hostId: r.hostId, catalog: CATALOG, game: r.gameType, n: r.n, opts: r.opts, phase: r.phase,
    teams: teamsOn(r), wins: r.wins, mySeat,
    players: [...r.players.values()].map(p => ({ id: p.id, name: p.name, online: online(r, p.id), seat: seatOf(r, p.id) })),
    seats: r.seats.map((x, s) => x ? { bot: !!x.bot, id: x.id || null, name: nameOf(r, s), online: x.bot ? true : online(r, x.id) } : null),
    chat: r.chat.slice(-80), g
  };
}
function broadcast(r) {
  for (const c of r.clients) { try { c.res.write(`data: ${JSON.stringify(view(r, c.pid))}\n\n`); } catch {} }
}

/* ---------- azioni ---------- */
function act(r, pid, a) {
  const p = r.players.get(pid); if (!p) return 'e.room';
  p.seen = Date.now();
  const host = pid === r.hostId, mySeat = seatOf(r, pid), G = M(r);
  switch (a.type) {
    case 'chat': {
      const text = clean(a.text, 300); if (!text) return null;
      if (Date.now() - (p.lastChat || 0) < 400) return 'e.slow';
      p.lastChat = Date.now(); r.chat.push({ n: ++r.chatN, from: p.name, pid, text }); if (r.chat.length > 120) r.chat.shift(); return null;
    }
    case 'seat': {
      const s = +a.seat; if (!(s >= 0 && s < r.n)) return 'e.seat';
      const x = r.seats[s];
      if (x && !(x.bot && r.phase === 'play') && !(x.bot && host)) return 'e.taken';
      if (r.phase === 'play' && mySeat >= 0) return 'e.inGame';
      if (mySeat >= 0) r.seats[mySeat] = null;
      r.seats[s] = { id: pid }; return null;
    }
    case 'stand': if (r.phase === 'play') return 'e.inGame'; if (mySeat >= 0) r.seats[mySeat] = null; return null;
    case 'bot': {
      if (!host) return 'e.host';
      const s = +a.seat; if (!(s >= 0 && s < r.n)) return 'e.seat';
      const x = r.seats[s];
      if (x && !x.bot && (online(r, x.id) && x.id !== pid)) return 'e.online';
      if (r.phase === 'play' && !x) return 'e.inGame';
      const used = new Set(r.seats.filter(isBot).map(b => b.name));
      r.seats[s] = { bot: true, name: BOT_NAMES.find(nm => !used.has(nm)) || 'Bot' };
      return null;
    }
    case 'unbot': { if (!host) return 'e.host'; if (r.phase === 'play') return 'e.inGame'; const s = +a.seat; if (isBot(r.seats[s])) r.seats[s] = null; return null; }
    case 'fillBots': {
      if (!host) return 'e.host'; if (r.phase === 'play') return 'e.inGame';
      for (let s = 0; s < r.n; s++) if (!r.seats[s]) { const used = new Set(r.seats.filter(isBot).map(b => b.name)); r.seats[s] = { bot: true, name: BOT_NAMES.find(nm => !used.has(nm)) || 'Bot' }; }
      return null;
    }
    case 'settings': {
      if (!host) return 'e.host'; if (r.phase === 'play') return 'e.inGame';
      if (a.game && GAMES[a.game] && (a.game !== r.gameType || (a.n && +a.n !== r.n))) setGame(r, a.game, +a.n || 0);
      else if (a.n && GAMES[r.gameType].seats.includes(+a.n)) setGame(r, r.gameType, +a.n);
      if (a.opt && G.opts.find(o => o.id === a.opt.id && o.vals.includes(+a.opt.v))) r.opts[a.opt.id] = +a.opt.v;
      return null;
    }
    case 'start': {
      if (!host) return 'e.host'; if (r.phase === 'play') return 'e.inGame';
      if (r.seats.some(x => !x)) return 'e.fill';
      startGame(r); return null;
    }
    case 'lobby': if (!host) return 'e.host'; toLobby(r); sys(r, 'l.lobby'); return null;
    case 'next': {
      if (!r.game) return 'e.noGame'; if (mySeat < 0 && !host) return 'e.spect';
      const g = r.game;
      if (g.state === 'handEnd') { G.nextHand(ctx(r), g); sys(r, 'l.newHand'); return null; }
      if (g.state === 'matchEnd') { clearTimers(r); r.game = G.create(ctx(r), r.n, r.opts, g); sys(r, 'l.newGame'); return null; }
      return 'e.notNow';
    }
    case 'move': {
      if (!r.game || r.phase !== 'play') return 'e.noGame';
      if (mySeat < 0) return 'e.spect';
      const m = a.m && typeof a.m === 'object' ? a.m : {};
      if (m.t === 'catch' || m.t === 'uno') return G.move(ctx(r), r.game, mySeat, m);
      if (!G.actors(r.game).includes(mySeat)) return r.game.state === 'trick' || r.game.state === 'show' ? 'e.wait' : 'e.turn';
      return G.move(ctx(r), r.game, mySeat, m);
    }
    case 'leave': {
      if (mySeat >= 0) { if (r.phase === 'play') { toLobby(r); sys(r, 'l.interrupted', { n: p.name }); } r.seats[mySeat] = null; }
      r.players.delete(pid); sys(r, 'l.left', { n: p.name });
      if (host) { const nh = [...r.players.keys()][0]; r.hostId = nh || null; }
      if (!r.players.size) { clearTimers(r); rooms.delete(r.code); }
      return null;
    }
  }
  return 'e.req';
}

/* ---------- musica: categorie = sottocartelle di public/music ---------- */
const AUDIO = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i;
function scanMusic() {
  const cats = [];
  const enc = rel => '/music/' + rel.split('/').map(encodeURIComponent).join('/');
  const title = f => f.replace(AUDIO, '').replace(/[_]+/g, ' ');
  function walk(dir, rel, depth) {
    let items = []; try { items = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    items.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true }));
    const tracks = items.filter(e => e.isFile() && AUDIO.test(e.name)).map(e => ({ title: title(e.name), url: enc(rel ? rel + '/' + e.name : e.name) }));
    if (tracks.length) cats.push({ name: rel, tracks });
    if (depth < 3) for (const e of items) if (e.isDirectory() && !e.name.startsWith('.')) walk(path.join(dir, e.name), rel ? rel + '/' + e.name : e.name, depth + 1);
  }
  walk(MUSIC, '', 0);
  return cats;
}

/* ---------- file statici (con Range per l'audio) ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.ogg': 'audio/ogg', '.oga': 'audio/ogg', '.opus': 'audio/ogg',
  '.wav': 'audio/wav', '.flac': 'audio/flac', '.webm': 'audio/webm' };
function serveStatic(req, res, urlPath) {
  let rel; try { rel = decodeURIComponent(urlPath); } catch { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const isAudio = type.startsWith('audio/');
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': isAudio ? 'public, max-age=86400' : 'no-cache' };
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      let start = range[1] ? +range[1] : st.size - +range[2], end = range[1] && range[2] ? +range[2] : st.size - 1;
      if (!range[1]) end = st.size - 1;
      if (start >= st.size || start < 0 || end < start) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      end = Math.min(end, st.size - 1);
      res.writeHead(206, Object.assign(headers, { 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 }));
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, Object.assign(headers, { 'Content-Length': st.size }));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

/* ---------- HTTP ---------- */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const pth = u.pathname;
  try {
    if (pth === '/api/music') return json(res, 200, { cats: scanMusic() });
    if (pth === '/api/create' && req.method === 'POST') {
      const b = await body(req), name = clean(b.name, 20), pid = clean(b.pid, 40);
      if (!name || !pid) return json(res, 400, { err: 'e.name' });
      const r = makeRoom(pid); r.players.set(pid, { id: pid, name, conns: 0, seen: Date.now() }); r.seats[0] = { id: pid };
      sys(r, 'l.created', { n: name }); return json(res, 200, { code: r.code });
    }
    if (pth === '/api/join' && req.method === 'POST') {
      const b = await body(req), name = clean(b.name, 20), pid = clean(b.pid, 40), code = clean(b.code, 8).toUpperCase();
      if (!name || !pid) return json(res, 400, { err: 'e.name' });
      const r = rooms.get(code); if (!r) return json(res, 404, { err: 'e.code' });
      const p = r.players.get(pid);
      if (p) p.name = name;
      else {
        if (r.players.size >= 16) return json(res, 400, { err: 'e.full' });
        r.players.set(pid, { id: pid, name, conns: 0, seen: Date.now() });
        if (!r.hostId) r.hostId = pid;
        if (r.phase === 'lobby') { const free = r.seats.findIndex(x => !x); if (free >= 0) r.seats[free] = { id: pid }; }
        sys(r, 'l.joined', { n: name });
      }
      touch(r); return json(res, 200, { code });
    }
    if (pth === '/api/events') {
      const r = rooms.get(String(u.searchParams.get('code') || '').toUpperCase()), pid = u.searchParams.get('pid');
      if (!r || !r.players.has(pid)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 2000\n\n');
      const c = { res, pid }, p = r.players.get(pid);
      r.clients.add(c); p.conns++; p.seen = Date.now();
      res.write(`data: ${JSON.stringify(view(r, pid))}\n\n`);
      broadcast(r);
      const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 20000);
      req.on('close', () => { clearInterval(ping); r.clients.delete(c); const pp = r.players.get(pid); if (pp) { pp.conns = Math.max(0, pp.conns - 1); pp.seen = Date.now(); } setTimeout(() => broadcast(r), 9500); });
      return;
    }
    if (pth === '/api/state') {
      const r = rooms.get(String(u.searchParams.get('code') || '').toUpperCase()), pid = u.searchParams.get('pid');
      if (!r || !r.players.has(pid)) return json(res, 404, { err: 'e.room' });
      r.players.get(pid).seen = Date.now();
      return json(res, 200, view(r, pid));
    }
    if (pth === '/api/act' && req.method === 'POST') {
      const b = await body(req), r = rooms.get(String(b.code || '').toUpperCase());
      if (!r) return json(res, 404, { err: 'e.room' });
      const err = act(r, String(b.pid || ''), b);
      if (err) return json(res, 400, { err });
      if (rooms.has(r.code)) touch(r);
      return json(res, 200, { ok: true });
    }
    if (pth === '/healthz') return json(res, 200, { ok: true, rooms: rooms.size });
    if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, pth);
    res.writeHead(405); res.end();
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { err: 'e.server' }); }
});
setInterval(() => { const now = Date.now(); for (const [c, r] of rooms) if (now - r.lastActive > 6 * 3600e3 && !r.clients.size) { clearTimers(r); rooms.delete(c); } }, 600e3).unref();
if (require.main === module) server.listen(PORT, () => console.log('Tavolo Verde in ascolto sulla porta ' + PORT));
module.exports = { GAMES, server };
