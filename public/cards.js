/* Disegno delle carte (solo HTML/CSS, nessuna immagine) */
(function () {
  const IT_SUIT = { D: { s: '🪙', n: 'den' }, C: { s: '🏆', n: 'cop' }, S: { s: '⚔️', n: 'spa' }, B: { s: '🪵', n: 'bas' } };
  const IT_FACE = { 1: 'A', 8: 'F', 9: 'C', 10: 'R' };
  const FR_SUIT = { c: '♣', d: '♦', s: '♠', h: '♥' };
  const FR_RANK = r => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }[r] || String(r));
  const LC = { y: '🏜️', b: '🌊', w: '🏔️', g: '🌿', r: '🌋' };
  const kind = c => c.startsWith('u:') ? 'uno' : c.startsWith('x:') ? 'lc' : /^[DCSB]\d/.test(c) ? 'it' : 'fr';
  function inner(c) {
    const k = kind(c);
    if (k === 'it') {
      const s = IT_SUIT[c[0]], v = +c.slice(1), lab = IT_FACE[v] || v;
      return { cls: 'it ' + s.n, html: `<span class="ci">${lab}</span><span class="cs">${s.s}</span><span class="ci b">${lab}</span>` };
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
    if (k === 'it') return (IT_FACE[+c.slice(1)] || c.slice(1)) + IT_SUIT[c[0]].s;
    if (k === 'fr') return c[0] === 'j' ? '🃏' : FR_RANK(parseInt(c.slice(1), 10)) + FR_SUIT[c[0]];
    if (k === 'uno') { const [, col, v] = c.split(':'); return ({ s: '⊘', r: '⇄', d: '+2', w: '◉', f: '+4' }[v] || v); }
    const [, col, v] = c.split(':'); return (+v ? v : '🤝') + LC[col];
  }
  window.TV = window.TV || {};
  Object.assign(window.TV, { card, back, cardLabel: label, LC_ICON: LC });
})();
