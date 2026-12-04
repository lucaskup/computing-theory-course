/* Seção 1: a MT M da lista 01, que decide {w0 | w ∈ {0,1}*}.
   δ é total (todas as combinações estão definidas), então M é um decisor. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const M = {
    states: ['q₁', 'q₂', 'qₐ', 'qᵣ'],
    sigma: ['0', '1'],
    gamma: ['0', '1', '⊔'],
    blank: '⊔',
    start: 'q₁',
    accept: 'qₐ',
    reject: 'qᵣ',
    delta: {
      'q₁': { '0': ['q₁', '0', 'D'], '1': ['q₁', '1', 'D'], '⊔': ['q₂', '⊔', 'E'] },
      'q₂': { '0': ['qₐ', '0', 'D'], '1': ['qᵣ', '1', 'D'], '⊔': ['qᵣ', '⊔', 'D'] },
    },
  };
  const MAX_STEPS = 500;
  const SPEED = 3; /* passos por segundo */

  function init() {
    TC.tm.machines.decisorW0 = M;
    const $ = (id) => document.getElementById(id);
    const cv = $('s1-tape');
    const inp = $('s1-input');
    const traceEl = $('s1-trace');
    const verdictEl = $('s1-verdict');
    const readoutEl = $('s1-readout');
    const btnStep = $('s1-step'), btnRun = $('s1-run'), btnReset = $('s1-reset');
    const table = TC.tm.buildDeltaTable(M);
    $('s1-delta').appendChild(table.el);

    let config = TC.tm.create(M, '');
    let running = false, acc = 0;

    function pushTrace() {
      const prev = traceEl.querySelector('li.current');
      if (prev) prev.classList.remove('current');
      const li = document.createElement('li');
      li.textContent = TC.tm.configString(M, config);
      li.classList.add('current');
      traceEl.appendChild(li);
      traceEl.parentElement.scrollTop = traceEl.parentElement.scrollHeight;
    }

    function updateStatus() {
      const error = TC.wordError(inp, '01');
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
      } else if (config.state === M.accept) {
        verdictEl.innerHTML = TC.icon('check') + ' aceita em ' + config.steps + ' passos';
        verdictEl.className = 'verdict accept';
      } else {
        verdictEl.innerHTML = TC.icon('x') + ' rejeita em ' + config.steps + ' passos';
        verdictEl.className = 'verdict reject';
      }
    }

    function redraw() { TC.tm.drawTape(cv, M, config); }

    function stepOnce() {
      if (config.halted) return;
      if (config.steps >= MAX_STEPS) { config.halted = true; config.limit = true; return; }
      const rule = TC.tm.step(M, config);
      table.highlight(rule);
      pushTrace();
    }

    function stopRun() {
      running = false;
      TC.btnLabel(btnRun, 'play', 'Rodar');
      TC.stopTicker(tick);
    }

    function tick(dt) {
      acc += dt * SPEED;
      while (acc >= 1 && !config.halted) { acc -= 1; stepOnce(); }
      redraw();
      updateStatus();
      if (config.halted) stopRun();
    }

    function resetMachine() {
      stopRun();
      config = TC.tm.create(M, inp.value);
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
    document.querySelectorAll('#s1 .preset-btn').forEach((b) => {
      b.addEventListener('click', () => {
        inp.value = b.dataset.preset;
        resetMachine();
      });
    });

    resetMachine();
    TC.plot.onRedraw(redraw);
    TC.plot.observeResize(cv, redraw);
  }

  TC.sections.push({ name: 's1-decisor-w0', init });
})();
