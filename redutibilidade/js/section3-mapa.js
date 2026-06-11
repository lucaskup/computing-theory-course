/* Seção 3: co-reconhecibilidade e o mapa das classes.
   Primeiro painel: o decisor que roda M1 (reconhece A) e M2 (reconhece o
   complemento) em paralelo. Segundo painel: o diagrama de Venn com as
   linguagens da aula posicionadas por clique. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* ── Painel 1: decisor paralelo ── */
  function initParallel() {
    const $ = (id) => document.getElementById(id);
    const stepsM1 = $('s3-steps-m1');
    const stepsM2 = $('s3-steps-m2');
    const verdict = $('s3-par-verdict');
    const status = $('s3-par-status');
    let timers = [];

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function dot(cls) {
      const d = document.createElement('span');
      d.className = 'step-dot ' + cls;
      return d;
    }

    function run(memberOfA) {
      clearTimers();
      stepsM1.innerHTML = '';
      stepsM2.innerHTML = '';
      verdict.innerHTML = '';
      status.textContent = 'alternando um passo de cada máquina…';
      const winner = memberOfA ? stepsM1 : stepsM2;
      const loser = memberOfA ? stepsM2 : stepsM1;
      const nSteps = 3 + Math.floor(Math.random() * 4);

      for (let i = 0; i < nSteps; i++) {
        timers.push(setTimeout(() => stepsM1.appendChild(dot('on1')), 480 * i + (memberOfA ? 0 : 240)));
        timers.push(setTimeout(() => stepsM2.appendChild(dot('on2')), 480 * i + (memberOfA ? 240 : 0)));
      }
      timers.push(setTimeout(() => {
        const acc = document.createElement('span');
        acc.className = 'step-acc';
        acc.textContent = 'aceita ✓';
        winner.appendChild(acc);
        const running = document.createElement('span');
        running.className = 'step-run';
        running.textContent = '… (pode rodar para sempre, já não importa)';
        loser.appendChild(running);
        if (memberOfA) {
          verdict.innerHTML = 'M₁ aceitou, então w ∈ A: o decisor <strong class="acc">aceita</strong>.';
        } else {
          verdict.innerHTML = 'M₂ aceitou, então w ∈ A̅: o decisor <strong class="rej">rejeita</strong>.';
        }
        status.textContent = 'o decisor parou em tempo finito';
      }, 480 * nSteps + 240));
    }

    $('s3-run-in').addEventListener('click', () => run(true));
    $('s3-run-out').addEventListener('click', () => run(false));
    status.textContent = 'escolha uma entrada para executar';
  }

  /* ── Painel 2: o mapa completo ── */
  const LANGS = {
    anbncn: {
      btn: 's3-l-anbncn', x: 0.50, y: 0.50, label: '{aⁿbⁿcⁿ}', name: '{aⁿbⁿcⁿ}',
      expl: 'Decidível: uma MT pode verificar os três blocos e sempre parar. ' +
        'Mora na interseção, é Turing-reconhecível e co-Turing-reconhecível ao mesmo tempo.',
    },
    amt: {
      btn: 's3-l-amt', x: 0.19, y: 0.44, label: 'A_{MT}', name: 'A<sub>MT</sub>',
      expl: 'Turing-reconhecível: a MT universal simula M sobre w e aceita se a simulação aceitar. ' +
        'Não é decidível, pela diagonalização da aula passada, então fica só na elipse da esquerda.',
    },
    halt: {
      btn: 's3-l-halt', x: 0.22, y: 0.65, label: 'HALT_{MT}', name: 'HALT<sub>MT</sub>',
      expl: 'Reconhecível: simule M sobre w e aceite se a simulação parar. ' +
        'Indecidível pela redução da seção 1, então também fica só na esquerda.',
    },
    coamt: {
      btn: 's3-l-coamt', x: 0.81, y: 0.44, label: 'A_{MT}', overline: true, name: 'A̅<sub>MT</sub>',
      expl: 'Co-reconhecível por definição (seu complemento, A<sub>MT</sub>, é reconhecível). ' +
        'Se também fosse reconhecível, A<sub>MT</sub> seria decidível pelo teorema, contradição: ' +
        'é o primeiro exemplo concreto de linguagem que nenhuma MT reconhece.',
    },
    emt: {
      btn: 's3-l-emt', x: 0.78, y: 0.65, label: 'E_{MT}', name: 'E<sub>MT</sub>',
      expl: 'Co-reconhecível: simulando M sobre todas as cadeias em paralelo, um reconhecedor ' +
        'confirma L(M) ≠ ∅ quando alguma cadeia é aceita. Indecidível pela redução com a ' +
        'máquina auxiliar M<sub>w</sub>, então fica fora da interseção.',
    },
    eqmt: {
      btn: 's3-l-eqmt', x: 0.50, y: 0.87, label: 'EQ_{MT}', name: 'EQ<sub>MT</sub>',
      expl: 'Fora das duas elipses: pode-se provar que EQ<sub>MT</sub> não é reconhecível nem ' +
        'co-reconhecível. Nem a resposta «sim» nem a resposta «não» podem ser confirmadas ' +
        'em tempo finito.',
    },
  };

  function initMap() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const canvas = $('s3-canvas');
    const explain = $('s3-explain');
    const statusEl = $('s3-map-status');
    const placed = new Set();
    let current = null;

    function draw() {
      const { ctx, w, h } = P.setup(canvas);
      P.clear(ctx, w, h);
      const t = P.theme();

      /* Caixa de todas as linguagens. */
      ctx.strokeStyle = t.line;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(8, 8, w - 16, h - 16, 12);
      ctx.stroke();
      ctx.fillStyle = t.comment;
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Todas as linguagens', 20, 26);

      /* As duas elipses: reconhecíveis (esquerda) e co-reconhecíveis (direita). */
      const ells = [
        { cx: 0.40 * w, cy: 0.52 * h, rx: 0.30 * w, ry: 0.31 * h, color: t.cyan },
        { cx: 0.60 * w, cy: 0.52 * h, rx: 0.30 * w, ry: 0.31 * h, color: t.orange },
      ];
      for (const e of ells) {
        ctx.save();
        ctx.globalAlpha = 0.10;
        ctx.fillStyle = e.color;
        ctx.beginPath();
        ctx.ellipse(e.cx, e.cy, e.rx, e.ry, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = e.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(e.cx, e.cy, e.rx, e.ry, 0, 0, 2 * Math.PI);
        ctx.stroke();
      }
      P.mathText(ctx, 'Turing-reconhecíveis', 0.24 * w, 0.16 * h, t.cyan, 'center', 12);
      P.mathText(ctx, 'co-Turing-reconhecíveis', 0.76 * w, 0.16 * h, t.orange, 'center', 12);
      P.mathText(ctx, 'decidíveis', 0.50 * w, 0.32 * h, t.fg, 'center', 12);

      /* Linguagens posicionadas. */
      for (const key of placed) {
        const L = LANGS[key];
        const x = L.x * w, y = L.y * h;
        const isCurrent = key === current;
        ctx.fillStyle = isCurrent ? t.purple : t.fg;
        ctx.beginPath();
        ctx.arc(x, y, isCurrent ? 4.4 : 3.4, 0, 2 * Math.PI);
        ctx.fill();
        if (isCurrent) {
          ctx.strokeStyle = t.purple;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(x, y, 8.5, 0, 2 * Math.PI);
          ctx.stroke();
        }
        const color = isCurrent ? t.purple : t.fg;
        P.mathText(ctx, L.label, x, y + 20, color, 'center', 12);
        if (L.overline) {
          /* Barra do complemento desenhada sobre o rótulo. */
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(x - 16, y + 8);
          ctx.lineTo(x + 10, y + 8);
          ctx.stroke();
        }
      }
    }

    function updateStatus() {
      const total = Object.keys(LANGS).length;
      if (placed.size < total) statusEl.textContent = placed.size + ' de ' + total + ' posicionadas';
      else statusEl.textContent = 'mapa completo';
    }

    for (const key of Object.keys(LANGS)) {
      const btn = document.getElementById(LANGS[key].btn);
      btn.addEventListener('click', () => {
        placed.add(key);
        current = key;
        btn.classList.add('explored');
        explain.innerHTML = '<strong>' + LANGS[key].name + '.</strong> ' + LANGS[key].expl;
        updateStatus();
        draw();
      });
    }

    P.observeResize(canvas, draw);
    P.onRedraw(draw);
    updateStatus();
    draw();
  }

  function init() {
    initParallel();
    initMap();
  }

  TC.sections.push({ name: 's3-mapa', init });
})();
