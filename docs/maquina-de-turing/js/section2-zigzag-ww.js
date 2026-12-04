/* Seção 2: MT₁ reconhece B = {w#w | w ∈ {0,1}*} por ziguezague, como no deck.
   O diagrama da aula omite qᵣ: combinações sem transição definida levam
   implicitamente à rejeição (tratado pelo motor em tm-engine.js). */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const MT1 = {
    states: ['q₁', 'q₂', 'q₃', 'q₄', 'q₅', 'q₆', 'q₇', 'q₈', 'qₐ', 'qᵣ'],
    sigma: ['0', '1', '#'],
    gamma: ['0', '1', '#', 'x', '⊔'],
    blank: '⊔',
    start: 'q₁',
    accept: 'qₐ',
    reject: 'qᵣ',
    delta: {
      'q₁': { '0': ['q₂', 'x', 'D'], '1': ['q₃', 'x', 'D'], '#': ['q₈', '#', 'D'] },
      'q₂': { '0': ['q₂', '0', 'D'], '1': ['q₂', '1', 'D'], '#': ['q₄', '#', 'D'] },
      'q₃': { '0': ['q₃', '0', 'D'], '1': ['q₃', '1', 'D'], '#': ['q₅', '#', 'D'] },
      'q₄': { 'x': ['q₄', 'x', 'D'], '0': ['q₆', 'x', 'E'] },
      'q₅': { 'x': ['q₅', 'x', 'D'], '1': ['q₆', 'x', 'E'] },
      'q₆': { '0': ['q₆', '0', 'E'], '1': ['q₆', '1', 'E'], 'x': ['q₆', 'x', 'E'], '#': ['q₇', '#', 'E'] },
      'q₇': { '0': ['q₇', '0', 'E'], '1': ['q₇', '1', 'E'], 'x': ['q₁', 'x', 'D'] },
      'q₈': { 'x': ['q₈', 'x', 'D'], '⊔': ['qₐ', '⊔', 'D'] },
    },
  };
  const MAX_STEPS = 5000;

  /* Diagrama de estados no estilo do deck (qᵣ no canto, sem arestas: toda
     transição ausente leva a ele implicitamente). Coordenadas em px CSS,
     com x proporcional à largura do canvas. */
  function diagramSpec(w) {
    const X = (f) => f * w;
    return {
      states: [
        { id: 'q₁', label: 'q_1', x: X(0.09), y: 148, start: true, startAngle: -Math.PI / 2 },
        { id: 'q₂', label: 'q_2', x: X(0.32), y: 60 },
        { id: 'q₄', label: 'q_4', x: X(0.56), y: 60 },
        { id: 'q₃', label: 'q_3', x: X(0.32), y: 236 },
        { id: 'q₅', label: 'q_5', x: X(0.56), y: 236 },
        { id: 'q₆', label: 'q_6', x: X(0.85), y: 148 },
        { id: 'q₇', label: 'q_7', x: X(0.45), y: 148 },
        { id: 'q₈', label: 'q_8', x: X(0.20), y: 308 },
        { id: 'qₐ', label: 'q_a', x: X(0.44), y: 308, accept: true },
        { id: 'qᵣ', label: 'q_r', x: X(0.85), y: 300 },
      ],
      edges: [
        { from: 'q₁', to: 'q₂', label: '0→x,D' },
        { from: 'q₁', to: 'q₃', label: '1→x,D' },
        { from: 'q₁', to: 'q₈', label: '#→D' },
        { from: 'q₂', to: 'q₂', label: '0,1→D', loopAngle: -Math.PI / 2 },
        { from: 'q₂', to: 'q₄', label: '#→D' },
        { from: 'q₃', to: 'q₃', label: '0,1→D', loopAngle: Math.PI / 2 },
        { from: 'q₃', to: 'q₅', label: '#→D' },
        { from: 'q₄', to: 'q₄', label: 'x→D', loopAngle: -Math.PI / 2 },
        { from: 'q₄', to: 'q₆', label: '0→x,E' },
        { from: 'q₅', to: 'q₅', label: 'x→D', loopAngle: Math.PI / 2 },
        { from: 'q₅', to: 'q₆', label: '1→x,E' },
        { from: 'q₆', to: 'q₆', label: '0,1,x→E', loopAngle: -Math.PI / 2 },
        { from: 'q₆', to: 'q₇', label: '#→E' },
        { from: 'q₇', to: 'q₇', label: '0,1→E', loopAngle: Math.PI / 2 },
        { from: 'q₇', to: 'q₁', label: 'x→D' },
        { from: 'q₈', to: 'q₈', label: 'x→D', loopAngle: Math.PI },
        { from: 'q₈', to: 'qₐ', label: '⊔→D' },
      ],
    };
  }

  function init() {
    TC.tm.machines.zigzagWW = MT1;
    const $ = (id) => document.getElementById(id);
    const cv = $('s2-tape');
    const cvDiag = $('s2-diagram');
    const inp = $('s2-input');
    const traceEl = $('s2-trace');
    const verdictEl = $('s2-verdict');
    const readoutEl = $('s2-readout');
    const slSpeed = $('s2-speed');
    const btnStep = $('s2-step'), btnRun = $('s2-run'), btnReset = $('s2-reset');
    const table = TC.tm.buildDeltaTable(MT1);
    $('s2-delta').appendChild(table.el);

    let config = TC.tm.create(MT1, '');
    let lastRule = null;
    let running = false, acc = 0;
    let speed = +slSpeed.value;

    function pushTrace() {
      const prev = traceEl.querySelector('li.current');
      if (prev) prev.classList.remove('current');
      const li = document.createElement('li');
      li.textContent = TC.tm.configString(MT1, config);
      li.classList.add('current');
      traceEl.appendChild(li);
      traceEl.parentElement.scrollTop = traceEl.parentElement.scrollHeight;
    }

    function updateStatus() {
      const error = TC.wordError(inp, '01#');
      btnStep.disabled = btnRun.disabled = Boolean(error);
      if (error) {
        readoutEl.textContent = '';
        verdictEl.textContent = error;
        verdictEl.className = 'verdict reject';
        return;
      }
      readoutEl.textContent = 'passo ' + config.steps + ' · estado ' + config.state +
        (config.steps === 0 && !config.halted ? ' · clique "Rodar" ou "Um passo"' : '');
      if (!config.halted) {
        verdictEl.textContent = '';
        verdictEl.className = 'verdict';
      } else if (config.limit) {
        verdictEl.innerHTML = TC.icon('pause') + ' limite de ' + MAX_STEPS + ' passos atingido';
        verdictEl.className = 'verdict limit';
      } else if (config.state === MT1.accept) {
        verdictEl.innerHTML = TC.icon('check') + ' aceita em ' + config.steps + ' passos';
        verdictEl.className = 'verdict accept';
      } else {
        verdictEl.innerHTML = TC.icon('x') + ' rejeita em ' + config.steps + (config.steps === 1 ? ' passo' : ' passos') +
          (lastRule && lastRule.implicit ? ' (transição implícita para qᵣ)' : '');
        verdictEl.className = 'verdict reject';
      }
    }

    function drawDiagram() {
      const { ctx, w, h } = TC.plot.setup(cvDiag);
      TC.plot.clear(ctx, w, h);
      const spec = diagramSpec(w);
      let activeEdge = -1;
      if (lastRule && !lastRule.implicit) {
        activeEdge = spec.edges.findIndex((e) => e.from === lastRule.from && e.to === lastRule.to);
      }
      TC.automata.draw(ctx, spec, { active: [config.state], activeEdge, radius: 18 });
    }

    function redraw() {
      TC.tm.drawTape(cv, MT1, config);
      drawDiagram();
    }

    function stepOnce() {
      if (config.halted) return;
      if (config.steps >= MAX_STEPS) { config.halted = true; config.limit = true; return; }
      lastRule = TC.tm.step(MT1, config);
      table.highlight(lastRule);
      pushTrace();
    }

    function stopRun() {
      running = false;
      TC.btnLabel(btnRun, 'play', 'Rodar');
      TC.stopTicker(tick);
    }

    function tick(dt) {
      acc += dt * speed;
      while (acc >= 1 && !config.halted) { acc -= 1; stepOnce(); }
      redraw();
      updateStatus();
      if (config.halted) stopRun();
    }

    function resetMachine() {
      stopRun();
      config = TC.tm.create(MT1, inp.value);
      lastRule = null;
      traceEl.innerHTML = '';
      table.clear();
      acc = 0;
      pushTrace();
      redraw();
      updateStatus();
    }

    btnStep.addEventListener('click', () => {
      stopRun();
      stepOnce();
      redraw();
      updateStatus();
    });
    btnRun.addEventListener('click', () => {
      if (running) { stopRun(); return; }
      if (config.halted) resetMachine();
      running = true;
      acc = 0;
      TC.btnLabel(btnRun, 'pause', 'Pausar');
      TC.startTicker(tick);
    });
    btnReset.addEventListener('click', resetMachine);
    inp.addEventListener('input', resetMachine);
    slSpeed.addEventListener('input', () => {
      speed = +slSpeed.value;
      $('s2-speed-val').textContent = speed;
    });
    document.querySelectorAll('#s2 .preset-btn').forEach((b) => {
      b.addEventListener('click', () => {
        inp.value = b.dataset.preset;
        resetMachine();
      });
    });

    inp.value = '01#01';
    $('s2-speed-val').textContent = speed;
    resetMachine();
    TC.plot.onRedraw(redraw);
    TC.plot.observeResize(cv, redraw);
    TC.plot.observeResize(cvDiag, drawDiagram);
  }

  TC.sections.push({ name: 's2-zigzag-ww', init });
})();
