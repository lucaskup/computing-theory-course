/* Desenho compartilhado de diagramas de estados (AFD, AFN, AP, MT) em canvas.
   As coordenadas dos estados são dadas em px CSS pelo chamador; o helper cuida
   de círculos, círculos duplos de aceitação, seta de estado inicial, arestas
   retas/curvas, laços e rótulos, além do destaque de estados/arestas ativos.

   Especificação:
     states: [{ id, x, y, label?, accept?, start?, startAngle? }]
     edges:  [{ from, to, label, bend?, loopAngle?, labelSide? }]
       bend      — deslocamento perpendicular em px (0 = reta; >0 desloca à
                   esquerda do sentido from→to). Use bends opostos para pares
                   de arestas em sentidos contrários.
       loopAngle — ângulo (rad) do laço quando from === to (padrão: -π/2, topo).
       labelSide — +1/-1 para empurrar o rótulo para um lado da aresta.
   Opções de draw():
     active      — Set/array de ids de estados destacados
     activeEdge  — índice (em edges) da aresta destacada
     radius      — raio do estado em px (padrão 22)
*/
(function () {
  'use strict';
  window.TC = window.TC || {};

  const TAU = 2 * Math.PI;

  function arrowHead(ctx, x, y, angle, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - size * Math.cos(angle - 0.45), y - size * Math.sin(angle - 0.45));
    ctx.lineTo(x - size * Math.cos(angle + 0.45), y - size * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
  }

  /* Rótulo com fundo na cor do canvas para não ser cortado pelas linhas. */
  function edgeLabel(ctx, text, x, y, color, bgColor) {
    ctx.font = '12px sans-serif';
    const w = ctx.measureText(text).width;
    ctx.fillStyle = bgColor;
    ctx.fillRect(x - w / 2 - 3, y - 8, w + 6, 16);
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.textBaseline = 'alphabetic';
  }

  function drawState(ctx, s, r, t, isActive) {
    ctx.lineWidth = isActive ? 2.4 : 1.5;
    ctx.strokeStyle = isActive ? t.purple : t.fg;
    ctx.fillStyle = isActive ? t.purple : 'transparent';
    ctx.globalAlpha = isActive ? 0.25 : 1;
    if (isActive) { ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.stroke();
    if (s.accept) { ctx.beginPath(); ctx.arc(s.x, s.y, r - 4, 0, TAU); ctx.stroke(); }
    TC.plot.mathText(ctx, s.label || s.id, s.x, s.y + 4, isActive ? t.purple : t.fg, 'center', 13);
    if (s.start) {
      const a = s.startAngle != null ? s.startAngle : Math.PI; /* chega da esquerda */
      const x0 = s.x + Math.cos(a) * (r + 26), y0 = s.y + Math.sin(a) * (r + 26);
      const x1 = s.x + Math.cos(a) * r, y1 = s.y + Math.sin(a) * r;
      ctx.strokeStyle = t.fg;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      arrowHead(ctx, x1, y1, Math.atan2(y1 - y0, x1 - x0), 7, t.fg);
    }
  }

  function drawEdge(ctx, e, byId, r, t, isActive, bgColor) {
    const color = isActive ? t.orange : t.comment;
    ctx.strokeStyle = color;
    ctx.lineWidth = isActive ? 2.2 : 1.3;
    const a = byId[e.from], b = byId[e.to];

    if (e.from === e.to) {
      /* Laço: pequeno círculo na borda do estado. */
      const ang = e.loopAngle != null ? e.loopAngle : -Math.PI / 2;
      const lr = r * 0.72;
      const cx = a.x + Math.cos(ang) * (r + lr * 0.85);
      const cy = a.y + Math.sin(ang) * (r + lr * 0.85);
      ctx.beginPath();
      ctx.arc(cx, cy, lr, ang + Math.PI * 0.78, ang + Math.PI * 0.78 + TAU * 0.82);
      ctx.stroke();
      const endA = ang + Math.PI * 0.78 + TAU * 0.82;
      arrowHead(ctx, cx + lr * Math.cos(endA), cy + lr * Math.sin(endA), endA + Math.PI / 2, 6.5, color);
      edgeLabel(ctx, e.label,
        a.x + Math.cos(ang) * (r + lr * 2.2),
        a.y + Math.sin(ang) * (r + lr * 2.2), color, bgColor);
      return;
    }

    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const ux = dx / d, uy = dy / d;       /* direção from→to */
    const px = -uy, py = ux;              /* perpendicular (esquerda) */
    const bend = e.bend || 0;

    /* Curva quadrática com controle deslocado; pontas na borda dos círculos. */
    const mx = (a.x + b.x) / 2 + px * bend * 2;
    const my = (a.y + b.y) / 2 + py * bend * 2;
    const a0 = Math.atan2(my - a.y, mx - a.x);
    const a1 = Math.atan2(my - b.y, mx - b.x);
    const sx = a.x + Math.cos(a0) * r, sy = a.y + Math.sin(a0) * r;
    const ex = b.x + Math.cos(a1) * r, ey = b.y + Math.sin(a1) * r;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
    arrowHead(ctx, ex, ey, Math.atan2(ey - my, ex - mx), 7, color);

    const side = e.labelSide != null ? e.labelSide : (bend >= 0 ? 1 : -1);
    edgeLabel(ctx, e.label,
      (sx + 2 * mx + ex) / 4 + px * side * 11,
      (sy + 2 * my + ey) / 4 + py * side * 11, color, bgColor);
  }

  /* Desenha o autômato inteiro. spec = {states, edges}; opts = {active, activeEdge, radius}. */
  function draw(ctx, spec, opts) {
    opts = opts || {};
    const t = TC.plot.theme();
    const r = opts.radius || 22;
    const active = new Set(opts.active || []);
    const byId = {};
    for (const s of spec.states) byId[s.id] = s;
    const bg = t.bg;
    spec.edges.forEach((e, i) => drawEdge(ctx, e, byId, r, t, i === opts.activeEdge, bg));
    for (const s of spec.states) drawState(ctx, s, r, t, active.has(s.id));
  }

  TC.automata = { draw };
})();
