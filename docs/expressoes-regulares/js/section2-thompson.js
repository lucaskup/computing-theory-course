/* Seção 2: construção de Thompson para (ab ∪ a)* em cinco etapas,
   com simulação do AFN final por conjuntos de estados (ε-fecho). */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* ───────── AFN final (etapa 5), fixo, com ids que casam com o desenho ─────────
     ks: novo inicial e de aceite; kus: inicial da união;
     ramo de cima (ab): k1 -a→ k2 -ε→ k3 -b→ k4 (aceite);
     ramo de baixo (a): kv1 -a→ kv2 (aceite);
     ε de volta: k4 → kus e kv2 → kus. */
  const NFA5 = {
    start: 'ks',
    accepts: ['ks', 'k4', 'kv2'],
    eps: {
      ks: ['kus'], kus: ['k1', 'kv1'], k1: [], k2: ['k3'], k3: [],
      k4: ['kus'], kv1: [], kv2: ['kus'],
    },
    sym: [
      { from: 'k1', sym: 'a', to: 'k2' },
      { from: 'k3', sym: 'b', to: 'k4' },
      { from: 'kv1', sym: 'a', to: 'kv2' },
    ],
  };

  function closure(set) {
    const seen = new Set(set);
    const stack = Array.from(set);
    while (stack.length) {
      const s = stack.pop();
      for (const t of NFA5.eps[s]) {
        if (!seen.has(t)) { seen.add(t); stack.push(t); }
      }
    }
    return seen;
  }

  /* Conjunto de estados ativos após consumir o prefixo str[0..n). */
  function activeAfter(str, n) {
    let cur = closure([NFA5.start]);
    for (let i = 0; i < n; i++) {
      const next = new Set();
      for (const tr of NFA5.sym) {
        if (tr.sym === str[i] && cur.has(tr.from)) next.add(tr.to);
      }
      cur = closure(next);
      if (cur.size === 0) return cur;
    }
    return cur;
  }

  /* ───────── etapas da construção ───────── */
  const STAGES = [
    {
      title: 'Etapa 1 de 5: AFN para o símbolo a',
      rule: 'Caso base: se a é um símbolo do alfabeto, a expressão a denota a linguagem {a}. ' +
        'O AFN tem um estado inicial, um estado de aceite e uma única transição a entre eles.',
      layout: (w, h, X) => ({
        states: [
          { id: 'a1', x: X(0.30), y: h * 0.5, label: ' ', start: true },
          { id: 'a2', x: X(0.62), y: h * 0.5, label: ' ', accept: true },
        ],
        edges: [{ from: 'a1', to: 'a2', label: 'a' }],
      }),
    },
    {
      title: 'Etapa 2 de 5: AFN para o símbolo b',
      rule: 'Caso base, de novo: a expressão b denota a linguagem {b}, com a mesma estrutura ' +
        'de dois estados. Esses fragmentos básicos serão combinados nas próximas etapas.',
      layout: (w, h, X) => ({
        states: [
          { id: 'b1', x: X(0.30), y: h * 0.5, label: ' ', start: true },
          { id: 'b2', x: X(0.62), y: h * 0.5, label: ' ', accept: true },
        ],
        edges: [{ from: 'b1', to: 'b2', label: 'b' }],
      }),
    },
    {
      title: 'Etapa 3 de 5: concatenação ab',
      rule: 'Concatenação: o estado de aceite do AFN de a deixa de ser de aceite e ganha uma ' +
        'transição ε para o estado inicial do AFN de b. O resultado aceita exatamente a string ab.',
      layout: (w, h, X) => ({
        states: [
          { id: 'c1', x: X(0.10), y: h * 0.5, label: ' ', start: true },
          { id: 'c2', x: X(0.36), y: h * 0.5, label: ' ' },
          { id: 'c3', x: X(0.62), y: h * 0.5, label: ' ' },
          { id: 'c4', x: X(0.88), y: h * 0.5, label: ' ', accept: true },
        ],
        edges: [
          { from: 'c1', to: 'c2', label: 'a' },
          { from: 'c2', to: 'c3', label: 'ε' },
          { from: 'c3', to: 'c4', label: 'b' },
        ],
      }),
    },
    {
      title: 'Etapa 4 de 5: união ab ∪ a',
      rule: 'União: um novo estado inicial conecta-se via transições ε aos estados iniciais ' +
        'dos AFNs de ab (ramo de cima) e de a (ramo de baixo). O não determinismo "aposta" nos ' +
        'dois ramos ao mesmo tempo.',
      layout: (w, h, X) => ({
        states: [
          { id: 'us', x: X(0.06), y: h * 0.50, label: ' ', start: true },
          { id: 'u1', x: X(0.28), y: h * 0.28, label: ' ' },
          { id: 'u2', x: X(0.47), y: h * 0.28, label: ' ' },
          { id: 'u3', x: X(0.66), y: h * 0.28, label: ' ' },
          { id: 'u4', x: X(0.85), y: h * 0.28, label: ' ', accept: true },
          { id: 'v1', x: X(0.34), y: h * 0.74, label: ' ' },
          { id: 'v2', x: X(0.60), y: h * 0.74, label: ' ', accept: true },
        ],
        edges: [
          { from: 'us', to: 'u1', label: 'ε' },
          { from: 'u1', to: 'u2', label: 'a' },
          { from: 'u2', to: 'u3', label: 'ε' },
          { from: 'u3', to: 'u4', label: 'b' },
          { from: 'us', to: 'v1', label: 'ε' },
          { from: 'v1', to: 'v2', label: 'a' },
        ],
      }),
    },
    {
      title: 'Etapa 5 de 5: fechamento de Kleene (ab ∪ a)*',
      rule: 'Fechamento de Kleene: um novo estado inicial, também de aceite (para reconhecer ε), ' +
        'liga-se via ε ao antigo estado inicial. Cada estado de aceite ganha uma transição ε de ' +
        'volta ao início da união, permitindo repetir ab ou a quantas vezes for preciso.',
      layout: (w, h, X) => ({
        states: [
          { id: 'ks', x: X(0.00), y: h * 0.52, label: ' ', start: true, accept: true },
          { id: 'kus', x: X(0.15), y: h * 0.52, label: ' ' },
          { id: 'k1', x: X(0.31), y: h * 0.28, label: ' ' },
          { id: 'k2', x: X(0.47), y: h * 0.28, label: ' ' },
          { id: 'k3', x: X(0.63), y: h * 0.28, label: ' ' },
          { id: 'k4', x: X(0.80), y: h * 0.28, label: ' ', accept: true },
          { id: 'kv1', x: X(0.36), y: h * 0.76, label: ' ' },
          { id: 'kv2', x: X(0.60), y: h * 0.76, label: ' ', accept: true },
        ],
        edges: [
          { from: 'ks', to: 'kus', label: 'ε' },
          { from: 'kus', to: 'k1', label: 'ε' },
          { from: 'k1', to: 'k2', label: 'a' },
          { from: 'k2', to: 'k3', label: 'ε' },
          { from: 'k3', to: 'k4', label: 'b' },
          { from: 'kus', to: 'kv1', label: 'ε' },
          { from: 'kv1', to: 'kv2', label: 'a', labelSide: -1 },
          { from: 'k4', to: 'kus', label: 'ε', bend: 55, labelSide: 1 },
          { from: 'kv2', to: 'kus', label: 'ε', bend: -80, labelSide: -1 },
        ],
      }),
    },
  ];

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const canvas = $('s2-nfa');
    const btnPrev = $('s2-prev'), btnNext = $('s2-next');
    const input = $('s2-input');
    const btnReset = $('s2-sim-reset'), btnStep = $('s2-sim-step'), btnPlay = $('s2-sim-play');
    const readout = $('s2-readout'), verdictEl = $('s2-verdict');

    const PRESETS = [
      ['s2-preset-eps', ''], ['s2-preset-a', 'a'], ['s2-preset-ab', 'ab'],
      ['s2-preset-aab', 'aab'], ['s2-preset-aba', 'aba'], ['s2-preset-abab', 'abab'],
      ['s2-preset-b', 'b'], ['s2-preset-abb', 'abb'],
    ];
    const testControls = [input, btnReset, btnStep, btnPlay]
      .concat(PRESETS.map(([id]) => $(id)));

    let stage = 1;     /* 1..5 */
    let word = 'aba';
    let pos = 0;       /* símbolos já consumidos */
    let playing = false, acc = 0;

    function draw() {
      const { ctx, w, h } = P.setup(canvas);
      P.clear(ctx, w, h);
      const margin = 52;
      const X = (f) => margin + f * (w - 2 * margin);
      const spec = STAGES[stage - 1].layout(w, h, X);
      const opts = { radius: 16 };
      if (stage === 5) {
        opts.active = Array.from(activeAfter(word, pos));
      }
      TC.automata.draw(ctx, spec, opts);
    }

    function updateTexts() {
      $('s2-stage-label').textContent = 'Etapa ' + stage + ' de 5';
      $('s2-caption').textContent = STAGES[stage - 1].title;
      $('s2-rule').textContent = STAGES[stage - 1].rule;
      btnPrev.disabled = stage === 1;
      btnNext.disabled = stage === 5;
      for (const el of testControls) el.disabled = stage !== 5;
    }

    function updateSim() {
      if (stage !== 5) {
        readout.textContent = 'Avance até a etapa 5 para simular o AFN.';
        verdictEl.innerHTML = '';
        return;
      }
      const error = TC.wordError(input, 'ab');
      if (error) {
        btnStep.disabled = btnPlay.disabled = true;
        readout.textContent = '';
        verdictEl.textContent = error;
        return;
      }
      const consumed = pos === 0 ? 'ε' : word.slice(0, pos);
      const rest = pos >= word.length ? 'ε' : word.slice(pos);
      const active = activeAfter(word, pos);
      readout.textContent = 'w = ' + (word === '' ? 'ε' : word) +
        ' · consumido: ' + consumed + ' · restante: ' + rest +
        ' · estados ativos: ' + active.size;
      const hasAccept = NFA5.accepts.some((a) => active.has(a));
      if (pos === word.length) {
        verdictEl.innerHTML = hasAccept
          ? '<span class="verdict-ok">w ∈ L((ab ∪ a)*) ✓</span>'
          : '<span class="verdict-bad">w ∉ L((ab ∪ a)*) ✗</span>';
      } else {
        verdictEl.textContent = 'Simulação em andamento: ' +
          (hasAccept
            ? 'o conjunto ativo contém um estado de aceitação.'
            : 'nenhum estado de aceitação ativo no momento.') +
          ' Avance os símbolos restantes para obter o veredicto.';
      }
    }

    function redraw() {
      updateTexts();
      updateSim();
      draw();
    }

    function stopPlay() {
      playing = false;
      TC.btnLabel(btnPlay, 'play', 'Animar');
      TC.stopTicker(tick);
    }

    function tick(dt) {
      acc += dt;
      while (acc >= 0.7) {
        acc -= 0.7;
        if (pos < word.length) pos++;
        if (pos >= word.length) { stopPlay(); break; }
      }
      redraw();
    }

    function setWord(w) {
      word = w;
      if (input.value !== word) input.value = word;
      pos = 0;
      stopPlay();
      redraw();
    }

    btnPrev.addEventListener('click', () => { stage = Math.max(1, stage - 1); stopPlay(); redraw(); });
    btnNext.addEventListener('click', () => { stage = Math.min(5, stage + 1); stopPlay(); redraw(); });

    input.addEventListener('input', () => setWord(input.value));
    for (const [id, w] of PRESETS) {
      $(id).addEventListener('click', () => setWord(w));
    }

    btnReset.addEventListener('click', () => { pos = 0; stopPlay(); redraw(); });
    btnStep.addEventListener('click', () => {
      if (pos < word.length) pos++;
      stopPlay();
      redraw();
    });
    btnPlay.addEventListener('click', () => {
      if (playing) { stopPlay(); redraw(); return; }
      if (pos >= word.length) pos = 0;
      playing = true;
      acc = 0;
      TC.btnLabel(btnPlay, 'pause', 'Pausar');
      TC.startTicker(tick);
    });

    input.value = word;
    redraw();
    P.onRedraw(draw);
    P.observeResize(canvas, draw);
  }

  TC.sections.push({ name: 's2-thompson', init });
})();
