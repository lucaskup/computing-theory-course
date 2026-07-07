/* Seção 2: redutibilidade por mapeamento A ≤m B.
   Canvas com os dois universos Σ*: f leva membros de A para dentro de B e
   não-membros de A para fora de B; um botão extra mostra uma f inválida.
   Embaixo, o exemplo concreto A_MT ≤m HALT_MT com a máquina M′. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const CAPTIONS = {
    member: 'w ∈ A, então f(w) ∈ B: a resposta «sim» é preservada pela tradução.',
    non: 'w ∉ A, então f(w) ∉ B: a resposta «não» também é preservada.',
    invalid: 'Esta função leva um não-membro de A para dentro de B: a equivalência w ∈ A ⟺ f(w) ∈ B falha, então ela não é uma redução.',
    clear: 'Membros de A caem dentro de B, não-membros de A caem fora de B.',
  };

  /* Exemplo concreto: f(⟨M, w⟩) = ⟨M′, w⟩, com a rejeição de M trocada por loop. */
  const CASES = {
    aceita: {
      m: 'M aceita w',
      mp: 'M′ aceita w e portanto para',
      inA: true, inHalt: true,
    },
    rejeita: {
      m: 'M rejeita w',
      mp: 'M′ entra em loop (a transição de rejeição virou loop)',
      inA: false, inHalt: false,
    },
    loop: {
      m: 'M entra em loop sobre w',
      mp: 'M′ entra em loop (herdado de M)',
      inA: false, inHalt: false,
    },
  };

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const canvas = $('s2-canvas');
    const caption = $('s2-caption');

    /* Setas guardadas em coordenadas normalizadas (0..1) para sobreviver a resize.
       kind: 'member' | 'non' | 'invalid'. */
    let arrows = [];
    let anim = null; /* { arrow, t } */

    /* Geometria dos dois universos, em px CSS, recalculada a cada draw. */
    function geom(w, h) {
      return {
        left: { x: 0.04 * w, y: 0.14 * h, w: 0.38 * w, h: 0.82 * h },
        right: { x: 0.58 * w, y: 0.14 * h, w: 0.38 * w, h: 0.82 * h },
        ellA: { cx: 0.23 * w, cy: 0.62 * h, rx: 0.115 * w, ry: 0.21 * h },
        ellB: { cx: 0.77 * w, cy: 0.62 * h, rx: 0.115 * w, ry: 0.21 * h },
      };
    }

    function arrowColor(kind, t) {
      if (kind === 'member') return t.green;
      if (kind === 'invalid') return t.red;
      return t.comment;
    }

    function drawArrow(ctx, w, h, a, progress, faded, t) {
      const x0 = a.sx * w, y0 = a.sy * h, x1 = a.ex * w, y1 = a.ey * h;
      const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 0.16 * h;
      const p = progress == null ? 1 : progress;
      ctx.save();
      ctx.globalAlpha = faded ? 0.28 : 1;
      ctx.strokeStyle = arrowColor(a.kind, t);
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.8;
      if (a.kind === 'invalid') ctx.setLineDash([5, 4]);

      /* Curva quadrática desenhada até o parâmetro p (subdivisão simples). */
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      const steps = 32;
      let px = x0, py = y0;
      for (let i = 1; i <= steps * p; i++) {
        const s = i / steps;
        px = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * mx + s * s * x1;
        py = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * my + s * s * y1;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      /* Ponto de origem sempre visível; ponta de seta quando completa. */
      ctx.beginPath();
      ctx.arc(x0, y0, 3.4, 0, 2 * Math.PI);
      ctx.fill();
      if (p >= 1) {
        const s = 1 - 1 / steps;
        const qx = (1 - s) * (1 - s) * x0 + 2 * (1 - s) * s * mx + s * s * x1;
        const qy = (1 - s) * (1 - s) * y0 + 2 * (1 - s) * s * my + s * s * y1;
        const ang = Math.atan2(y1 - qy, x1 - qx);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 - 9 * Math.cos(ang - 0.42), y1 - 9 * Math.sin(ang - 0.42));
        ctx.lineTo(x1 - 9 * Math.cos(ang + 0.42), y1 - 9 * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fill();
      }
      /* Rótulo f no topo da curva da seta corrente. */
      if (!faded) {
        ctx.globalAlpha = 1;
        P.mathText(ctx, 'f', (x0 + x1) / 2, my + 0.10 * h, ctx.strokeStyle, 'center', 13);
      }
      ctx.restore();
    }

    function draw() {
      const { ctx, w, h } = P.setup(canvas);
      P.clear(ctx, w, h);
      const t = P.theme();
      const g = geom(w, h);

      /* Universos Σ*. */
      for (const box of [g.left, g.right]) {
        ctx.strokeStyle = t.line;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(box.x, box.y, box.w, box.h, 10);
        ctx.stroke();
      }
      P.mathText(ctx, 'Σ*', g.left.x + g.left.w / 2, g.left.y + 18, t.comment, 'center', 13);
      P.mathText(ctx, 'Σ*', g.right.x + g.right.w / 2, g.right.y + 18, t.comment, 'center', 13);

      /* Conjuntos A e B. */
      const fills = [
        { e: g.ellA, color: t.green, label: 'A' },
        { e: g.ellB, color: t.cyan, label: 'B' },
      ];
      for (const f of fills) {
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.ellipse(f.e.cx, f.e.cy, f.e.rx, f.e.ry, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(f.e.cx, f.e.cy, f.e.rx, f.e.ry, 0, 0, 2 * Math.PI);
        ctx.stroke();
        P.mathText(ctx, f.label, f.e.cx, f.e.cy + 5, f.color, 'center', 15);
      }

      for (const a of arrows) drawArrow(ctx, w, h, a, 1, true, t);
      if (anim) drawArrow(ctx, w, h, anim.arrow, Math.min(1, anim.t), false, t);
      else if (arrows.length) drawArrow(ctx, w, h, arrows[arrows.length - 1], 1, false, t);
    }

    /* Sorteio de pontos em coordenadas normalizadas. */
    function inEllipse(e, w, h) {
      const ang = Math.random() * 2 * Math.PI;
      const r = 0.35 + 0.5 * Math.sqrt(Math.random());
      return {
        x: (e.cx + r * e.rx * Math.cos(ang)) / w,
        y: (e.cy + r * e.ry * Math.sin(ang)) / h,
      };
    }

    function outsideEllipse(box, e, w, h) {
      for (let i = 0; i < 60; i++) {
        const x = box.x + (0.1 + 0.8 * Math.random()) * box.w;
        const y = box.y + (0.16 + 0.74 * Math.random()) * box.h;
        const dx = (x - e.cx) / e.rx, dy = (y - e.cy) / e.ry;
        if (dx * dx + dy * dy > 1.45) return { x: x / w, y: y / h };
      }
      return { x: (box.x + 0.15 * box.w) / w, y: (box.y + 0.22 * box.h) / h };
    }

    function tick(dt) {
      if (!anim) { TC.stopTicker(tick); return; }
      anim.t += dt * 1.6;
      if (anim.t >= 1) {
        arrows.push(anim.arrow);
        if (arrows.length > 5) arrows.shift();
        anim = null;
        TC.stopTicker(tick);
      }
      draw();
    }

    function launch(kind) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
      const g = geom(w, h);
      let src, dst;
      if (kind === 'member') {
        src = inEllipse(g.ellA, w, h);
        dst = inEllipse(g.ellB, w, h);
      } else if (kind === 'non') {
        src = outsideEllipse(g.left, g.ellA, w, h);
        dst = outsideEllipse(g.right, g.ellB, w, h);
      } else {
        src = outsideEllipse(g.left, g.ellA, w, h);
        dst = inEllipse(g.ellB, w, h);
      }
      if (anim) { arrows.push(anim.arrow); if (arrows.length > 5) arrows.shift(); }
      anim = { arrow: { sx: src.x, sy: src.y, ex: dst.x, ey: dst.y, kind }, t: 0 };
      caption.textContent = CAPTIONS[kind];
      TC.startTicker(tick);
    }

    $('s2-member').addEventListener('click', () => launch('member'));
    $('s2-nonmember').addEventListener('click', () => launch('non'));
    $('s2-invalid').addEventListener('click', () => launch('invalid'));
    $('s2-clear').addEventListener('click', () => {
      arrows = [];
      anim = null;
      caption.textContent = CAPTIONS.clear;
      draw();
    });

    P.observeResize(canvas, draw);
    P.onRedraw(draw);
    draw();

    /* ── Exemplo concreto A_MT ≤m HALT_MT: caso exaustivo, um botão por
       comportamento de M; a conclusão só aparece após conferir os três. ── */
    const concrete = $('s2-concrete');
    const cStatus = $('s2-concrete-status');
    const cConclusion = $('s2-conclusion');
    const cButtons = {
      aceita: $('s2-case-aceita'),
      rejeita: $('s2-case-rejeita'),
      loop: $('s2-case-loop'),
    };
    let cExplored = { aceita: false, rejeita: false, loop: false };

    function simNao(v) {
      return v ? '<span class="yes">sim</span>' : '<span class="no">não</span>';
    }

    function updateConcreteStatus() {
      const done = Object.values(cExplored).filter(Boolean).length;
      if (done < 3) cStatus.textContent = 'confira os três casos (' + done + ' de 3)';
      else cStatus.textContent = 'equivalência confirmada nos três casos';
    }

    function renderConcrete(key) {
      const c = CASES[key];
      /* O veredito de equivalência é computado dos dados, não afirmado. */
      const eq = c.inA === c.inHalt;
      concrete.innerHTML =
        '<div class="map-row"><span class="map-key">Comportamento de M sobre w</span>' +
        '<span class="map-val">' + c.m + '</span></div>' +
        '<div class="map-row"><span class="map-key">Comportamento de M′ sobre w</span>' +
        '<span class="map-val">' + c.mp + '</span></div>' +
        '<div class="map-row"><span class="map-key">⟨M, w⟩ ∈ A<sub>MT</sub>?</span>' +
        '<span class="map-val">' + simNao(c.inA) + '</span></div>' +
        '<div class="map-row"><span class="map-key">⟨M′, w⟩ ∈ HALT<sub>MT</sub>?</span>' +
        '<span class="map-val">' + simNao(c.inHalt) + '</span></div>' +
        '<div class="map-row"><span class="map-key">Equivalência preservada?</span>' +
        '<span class="map-val">' + (eq
          ? '<span class="yes">✓</span> as duas respostas coincidem'
          : '<span class="no">✗</span> as respostas divergem') + '</span></div>';
      cExplored[key] = true;
      cButtons[key].classList.add('explored');
      if (cExplored.aceita && cExplored.rejeita && cExplored.loop) {
        cConclusion.classList.remove('hidden');
      }
      updateConcreteStatus();
    }

    function resetConcrete() {
      cExplored = { aceita: false, rejeita: false, loop: false };
      Object.values(cButtons).forEach((b) => b.classList.remove('explored'));
      cConclusion.classList.add('hidden');
      concrete.innerHTML = '';
      updateConcreteStatus();
    }

    Object.keys(cButtons).forEach((key) => {
      cButtons[key].addEventListener('click', () => renderConcrete(key));
    });
    $('s2-concrete-reset').addEventListener('click', resetConcrete);
    resetConcrete();
  }

  TC.sections.push({ name: 's2-mapeamento', init });
})();
