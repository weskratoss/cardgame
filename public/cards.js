/* Disegno delle carte (solo HTML/CSS, nessuna immagine) */
(function () {
  const IT_SUIT = { D: { s: '🪙', n: 'den' }, C: { s: '🏆', n: 'cop' }, S: { s: '⚔️', n: 'spa' }, B: { s: '🪵', n: 'bas' } };
  const IT_FACE = {};
  /* simboli dei semi napoletani disegnati in SVG */
  const SV = {
    D: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#e9b93b" stroke="#8a5a00" stroke-width="6"/><circle cx="50" cy="50" r="28" fill="#f7da7e" stroke="#8a5a00" stroke-width="4"/><path d="M50 30L56 44H71L59 53L63 68L50 59L37 68L41 53L29 44H44Z" fill="#b5830c"/></svg>',
    C: '<svg viewBox="0 0 100 100"><path d="M16 8H84Q86 52 50 61Q14 52 16 8Z" fill="#c62828" stroke="#701010" stroke-width="4"/><path d="M22 15H78" stroke="#f1c40f" stroke-width="5"/><rect x="44" y="59" width="12" height="22" fill="#d4a017" stroke="#8a6500" stroke-width="2"/><ellipse cx="50" cy="87" rx="25" ry="9" fill="#d4a017" stroke="#8a6500" stroke-width="3"/></svg>',
    S: '<svg viewBox="0 0 100 100"><path d="M50 2L60 16L58 66H42L40 16Z" fill="#d7e0ea" stroke="#1f4a8a" stroke-width="4"/><path d="M50 12V62" stroke="#8ea4bd" stroke-width="3"/><rect x="22" y="64" width="56" height="10" rx="5" fill="#1f4a8a"/><rect x="44" y="74" width="12" height="15" fill="#7a4a21"/><circle cx="50" cy="93" r="6.5" fill="#1f4a8a"/></svg>',
    B: '<svg viewBox="0 0 100 100"><path d="M39 97L32 24Q50 -6 68 24L61 97Z" fill="#3f8f3a" stroke="#1b4c19" stroke-width="4"/><circle cx="43" cy="40" r="5.5" fill="#b8e0b0"/><circle cx="58" cy="57" r="5.5" fill="#b8e0b0"/><circle cx="45" cy="74" r="4.5" fill="#b8e0b0"/><path d="M37 14Q50 2 63 14" stroke="#c0392b" stroke-width="5" fill="none"/></svg>'
  };
  const PIPS = { 1: [[50, 50]], 2: [[50, 24], [50, 76]], 3: [[50, 18], [50, 50], [50, 82]], 4: [[30, 24], [70, 24], [30, 76], [70, 76]],
    5: [[30, 20], [70, 20], [50, 50], [30, 80], [70, 80]], 6: [[30, 18], [70, 18], [30, 50], [70, 50], [30, 82], [70, 82]],
    7: [[30, 15], [70, 15], [50, 33], [30, 52], [70, 52], [30, 85], [70, 85]] };
  const FIG = { 8: '💂', 9: '🏇', 10: '🤴' };
  const FR_SUIT = { c: '♣', d: '♦', s: '♠', h: '♥' };
  const FR_RANK = r => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
  const LC = { y: '🏜️', b: '🌊', w: '🏔️', g: '🌿', r: '🌋' };
  const kind = c => c.startsWith('u:') ? 'uno' : c.startsWith('x:') ? 'lc' : /^[DCSB]\d/.test(c) ? 'it' : 'fr';
  function inner(c) {
    const k = kind(c);
    if (k === 'it') {
      const su = c[0], v = +c.slice(1), sv = SV[su], cls = 'it ' + IT_SUIT[su].n;
      const idx = `<span class="ci">${v}<i>${sv}</i></span><span class="ci b">${v}<i>${sv}</i></span>`;
      if (v <= 7) return { cls: cls + ' n' + v, html: idx + `<div class="pips">${PIPS[v].map(([x, y]) => `<span style="left:${x}%;top:${y}%">${sv}</span>`).join('')}</div>` };
      const nm = (window.TV && TV.t) ? TV.t('fig.' + v) : ({ 8: 'Fante', 9: 'Cavallo', 10: 'Re' })[v];
      return { cls: cls + ' figure', html: idx + `<div class="fig"><span class="fe">${FIG[v]}</span><span class="fp">${sv}</span><span class="fl">${nm}</span></div>` };
    }
    if (k === 'fr') {
      if (c[0] === 'j') return { cls: 'fr jk', html: '<span class="ci">★</span><span class="cs">🃏</span><span class="ci b">★</span>' };
      const s = c[0], r = FR_RANK(parseInt(c.slice(1), 10));
      return { cls: 'fr ' + (s === 'd' || s === 'h' ? 'red' : 'blk'), html: `<span class="ci">${r}<i>${FR_SUIT[s]}</i></span><span class="cs">${FR_SUIT[s]}</span><span class="ci b">${r}<i>${FR_SUIT[s]}</i></span>` };
    }
    if (k === 'uno') {
      const [, col, v] = c.split(':');
      const sym = { s: '⊘', r: '⇄', d: '+2', w: '◉', f: '+4' }[v] || v;
      return { cls: 'uno u' + col + (col === 'k' ? ' wild' : ''), html: `<span class="ci">${sym}</span><span class="uo"><b>${sym}</b></span><span class="ci b">${sym}</span>` };
    }
    const [, col, v] = c.split(':');
    const lab = +v === 0 ? '🤝' : v;
    return { cls: 'lc l' + col, html: `<span class="ci">${lab}</span><span class="cs">${LC[col]}</span><span class="ci b">${lab}</span>` };
  }
  /* opts: {sm, xs, sel, dim, play, attr} */
  function card(c, o = {}) {
    if (!c) return `<div class="card back${o.sm ? ' sm' : ''}${o.xs ? ' xs' : ''}"></div>`;
    const x = inner(c);
    const cls = ['card', x.cls, o.sm && 'sm', o.xs && 'xs', o.sel && 'sel', o.dim && 'dim', o.play && 'playable', o.extra].filter(Boolean).join(' ');
    return `<div class="${cls}" data-card="${c}"${o.attr || ''}>${x.html}</div>`;
  }
  const back = (o = {}) => `<div class="card back ${o.kind || ''}${o.sm ? ' sm' : ''}${o.xs ? ' xs' : ''}"></div>`;
  function label(c) {   // nome leggibile per i messaggi
    const k = kind(c);
    if (k === 'it') return c.slice(1) + IT_SUIT[c[0]].s;
    if (k === 'fr') return c[0] === 'j' ? '🃏' : FR_RANK(parseInt(c.slice(1), 10)) + FR_SUIT[c[0]];
    if (k === 'uno') { const [, col, v] = c.split(':'); return ({ s: '⊘', r: '⇄', d: '+2', w: '◉', f: '+4' }[v] || v); }
    const [, col, v] = c.split(':'); return (+v ? v : '🤝') + LC[col];
  }
  window.TV = window.TV || {};
  Object.assign(window.TV, { card, back, cardLabel: label, LC_ICON: LC, SUIT_SVG: SV });
})();
