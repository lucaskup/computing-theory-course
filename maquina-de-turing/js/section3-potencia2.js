/* Seção 3: MT₂ decide A = {0^(2ⁿ) | n ≥ 0} marcando metade dos zeros a cada
   varredura, com a mesma tabela de transições do diagrama dos slides. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const MT2 = {
    states: ['q₁', 'q₂', 'q₃', 'q₄', 'q₅', 'qₐ', 'qᵣ'],
    sigma: ['0'],
    gamma: ['0', 'x', '⊔'],
    blank: '⊔',
    start: 'q₁',
    accept: 'qₐ',
    reject: 'qᵣ',
    delta: {
      'q₁': { '0': ['q₂', '⊔', 'D'], '⊔': ['qᵣ', '⊔', 'D'], 'x': ['qᵣ', 'x', 'D'] },
      'q₂': { 'x': ['q₂', 'x', 'D'], '0': ['q₃', 'x', 'D'], '⊔': ['qₐ', '⊔', 'D'] },
      'q₃': { '0': ['q₄', '0', 'D'], 'x': ['q₃', 'x', 'D'], '⊔': ['q₅', '⊔', 'E'] },
      'q₄': { '0': ['q₃', 'x', 'D'], 'x': ['q₄', 'x', 'D'], '⊔': ['qᵣ', '⊔', 'D'] },
      'q₅': { '0': ['q₅', '0', 'E'], 'x': ['q₅', 'x', 'E'], '⊔': ['q₂', '⊔', 'D'] },
    },
  };
  const MAX_STEPS = 5000;
  const N_MIN = 1, N_MAX = 64, SLIDER_MAX = 16;

  function init() {
    TC.tm.machines.potencia2 = MT2;
    const $ = (id) => document.getElementById(id);
    const cv = $('s3-tape');
    const slN = $('s3-n');
    const numN = $('s3-ninput');
    const traceEl = $('s3-trace');
    const verdictEl = $('s3-verdict');
    const readoutEl = $('s3-readout');
    const passesEl = $('s3-passes');
    const slSpeed = $('s3-speed');
    const btnStep = $('s3-step'), btnRun = $('s3-run'), btnReset = $('s3-reset');
    const table = TC.tm.buildDeltaTable(MT2);
    $('s3-delta').appendChild(table.el);

    let n = +slN.value;
    let config = TC.tm.create(MT2, '');
    let lastRule = null;
    let pass = 1;
    let chain = [];
    let running = false, acc = 0;
    let speed = +slSpeed.value;

    function countZeros() {
      let c = 0;
      for (const s of config.tape) if (s === '0') c += 1;
      return c;
    }

    function pushTrace() {
      const prev = traceEl.querySelector('li.current');
      if (prev) prev.classList.remove('current');
      const li = document.createElement('li');
      li.textContent = TC.tm.configString(MT2, config);
      li.classList.add('current');
      traceEl.appendChild(li);
      traceEl.parentElement.scrollTop = traceEl.parentElement.scrollHeight;
    }

    function updateStatus() {
      readoutEl.textContent = 'passo ' + config.steps + ' · estado ' + config.state +
        (config.steps === 0 && !config.halted ? ' · clique "Rodar" ou "Um passo"' : '');
      passesEl.textContent = 'varredura nº ' + pass +
        ' · zeros não marcados por varredura: ' + chain.join(' → ');
      if (!config.halted) {
        verdictEl.textContent = '';
        verdictEl.className = 'verdict';
      } else if (config.limit) {
        verdictEl.innerHTML = TC.icon('pause') + ' limite de ' + MAX_STEPS + ' passos atingido';
        verdictEl.className = 'verdict limit';
      } else if (config.state === MT2.accept) {
        verdictEl.innerHTML = TC.icon('check') + ' aceita em ' + config.steps + ' passos: |w| = ' + n + ' é potência de 2';
        verdictEl.className = 'verdict accept';
      } else {
        verdictEl.innerHTML = TC.icon('x') + ' rejeita em ' + config.steps + ' passos: |w| = ' + n + ' não é potência de 2';
        verdictEl.className = 'verdict reject';
      }
    }

    function redraw() { TC.tm.drawTape(cv, MT2, config); }

    function stepOnce() {
      if (config.halted) return;
      if (config.steps >= MAX_STEPS) { config.halted = true; config.limit = true; return; }
      lastRule = TC.tm.step(MT2, config);
      table.highlight(lastRule);
      pushTrace();
      /* A cabeça terminou de rebobinar: começa uma nova varredura. O 0
         inicial, apagado como sentinela por δ(q₁, 0), conta como marcado. */
      if (lastRule.from === 'q₅' && lastRule.to === 'q₂') {
        pass += 1;
        chain.push(countZeros() + 1);
      }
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
      config = TC.tm.create(MT2, '0'.repeat(n));
      lastRule = null;
      pass = 1;
      chain = [n];
      traceEl.innerHTML = '';
      table.clear();
      acc = 0;
      pushTrace();
      redraw();
      updateStatus();
    }

    function setN(value, fromSlider) {
      n = Math.min(N_MAX, Math.max(N_MIN, Math.round(value) || N_MIN));
      if (!fromSlider) slN.value = Math.min(SLIDER_MAX, n);
      if (numN.value !== String(n)) numN.value = n;
      $('s3-n-val').textContent = n;
      resetMachine();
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
    slN.addEventListener('input', () => setN(+slN.value, true));
    numN.addEventListener('change', () => setN(+numN.value, false));
    slSpeed.addEventListener('input', () => {
      speed = +slSpeed.value;
      $('s3-speed-val').textContent = speed;
    });
    document.querySelectorAll('#s3 .preset-btn').forEach((b) => {
      b.addEventListener('click', () => setN(+b.dataset.n, false));
    });

    $('s3-speed-val').textContent = speed;
    setN(n, true);
    TC.plot.onRedraw(redraw);
    TC.plot.observeResize(cv, redraw);
  }

  TC.sections.push({ name: 's3-potencia2', init });
})();
