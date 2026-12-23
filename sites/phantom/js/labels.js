// Label atlases: one 4096² canvas per media atlas, 6x6 cells of 682.67 px, drawn at runtime with the page fonts.
// Layout constants measured from the reference atlas (logo top-left, mono title top-right, pills + year at the bottom).
(() => {
  const YS = window.YS;
  const CS = 4096 / 6;
  const cap = (s) => s.toUpperCase();

  function logo(ctx, c, x, y) {
    const name = c.case === 'upper' ? c.name.toUpperCase() : c.case === 'lower' ? c.name.toLowerCase() : c.name;
    const fam = c.font === 'Georgia' ? 'Georgia, serif' : c.font === 'DM Mono' ? "'YS Mono'" : "'YS Sans'";
    const size = c.font === 'DM Mono' ? 20 : 25;
    ctx.save();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    let ox = x;
    const m = c.mark, s = 17;
    if (m === 'circle') { ctx.beginPath(); ctx.arc(ox + s / 2, y, s / 2, 0, 7); ctx.fill(); ox += s + 8; }
    else if (m === 'square') { ctx.fillRect(ox, y - s / 2, s, s); ox += s + 8; }
    else if (m === 'tri') { ctx.beginPath(); ctx.moveTo(ox, y + s / 2); ctx.lineTo(ox + s / 2, y - s / 2); ctx.lineTo(ox + s, y + s / 2); ctx.fill(); ox += s + 8; }
    else if (m === 'star') { ctx.font = `700 30px 'YS Sans'`; ctx.fillText('✳', ox, y + 1); ox += 30; }
    else if (m === 'bars') { for (let i = 0; i < 4; i++) ctx.fillRect(ox + i * 6, y - 4 - i * 3, 4, 8 + i * 6); ox += 30; }
    else if (m === 'grid') { for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(ox + 4 + (i % 3) * 8, y - 8 + ((i / 3) | 0) * 8, 3, 0, 7); ctx.fill(); } ox += 30; }
    ctx.font = `${c.italic ? 'italic ' : ''}${c.weight} ${size}px ${fam}`;
    if (c.font === 'YS Sans' || c.font === 'Inter Tight') ctx.letterSpacing = '-0.5px';
    ctx.fillText(name, ox, y + 1);
    if (m === 'dot') { const w = ctx.measureText(name).width; ctx.beginPath(); ctx.arc(ox + w + 7, y + 8, 4, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  function pill(ctx, x, y, text, outline) {
    ctx.font = `500 21px 'YS Mono'`; ctx.letterSpacing = '-1.4px';
    const w = ctx.measureText(text).width + 28, h = 38, r = 19;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (outline) { ctx.strokeStyle = 'rgba(255,255,255,0.125)'; ctx.lineWidth = 2; ctx.stroke(); }
    else { ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(text, x + 14, y + h / 2 + 1); ctx.letterSpacing = '0px';
    return w;
  }

  YS.makeLabels = () => {
    const clients = Object.fromEntries(YS.clients.map((c) => [c.name, c]));
    const canv = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 4096; return c; });
    for (const p of YS.projects) {
      const ctx = canv[p.atlas].getContext('2d');
      const ox = p.cx * CS, oy = p.cy * CS;
      ctx.save(); ctx.translate(ox, oy);
      logo(ctx, clients[p.client], 33, 51);
      ctx.font = `500 21px 'YS Mono'`; ctx.letterSpacing = '-1.4px'; ctx.fillStyle = '#fff'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(cap(p.title), CS - 21, 62);
      ctx.fillText(String(p.year), CS - 21, 645);
      ctx.textAlign = 'left'; ctx.letterSpacing = '0px';
      let x = 20;
      x += pill(ctx, x, 608, cap(p.zone), true) + 8;
      for (const f of p.features) x += pill(ctx, x, 608, cap(f), false) + 8;
      ctx.restore();
    }
    return canv;
  };
})();
