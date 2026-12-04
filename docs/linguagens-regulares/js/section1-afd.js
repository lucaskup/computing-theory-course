/* Seção 1: simulação passo a passo do AFD M₁ dos slides.
   M₁ = (Q, Σ, δ, q₁, F), Q = {q₁,q₂,q₃}, Σ = {0,1}, F = {q₃},
   L(M₁) = {w | w contém a substring 11}.
   δ: q₁,0→q₁; q₁,1→q₂; q₂,0→q₁; q₂,1→q₃; q₃,0→q₃; q₃,1→q₃. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const DELTA = {
    q1: { '0': 'q1', '1': 'q2' },
    q2: { '0': 'q1', '1': 'q3' },
    q3: { '0': 'q3', '1': 'q3' },
  };
  const ACCEPT = new Set(['q3']);
  const SUB = { q1: 'q₁', q2: 'q₂', q3: 'q₃' };
  const SUP = { '0': '⁰', '1': '¹' };
  const STEPS_PER_SEC = 2;
  const HINT = 'Pressione "Um passo" para consumir um símbolo, ou "Rodar".';

  /* Arestas fixas; bend negativo arqueia o par q₁↔q₂ para fora da linha. */
  const EDGES = [
    { from: 'q1', to: 'q1', label: '0' },
    { from: 'q1', to: 'q2', label: '1', bend: -26 },
    { from: 'q2', to: 'q1', label: '0', bend: -26 },
    { from: 'q2', to: 'q3', label: '1', labelSide: -1 },
    { from: 'q3', to: 'q3', label: '0,1' },
  ];
  const EDGE_OF = { 'q1|0': 0, 'q1|1': 1, 'q2|0': 2, 'q2|1': 3, 'q3|0': 4, 'q3|1': 4 };

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cv = $('s1-canvas');
    const inp = $('s1-input');
    const btnStep = $('s1-step'), btnRun = $('s1-run'), btnReset = $('s1-reset');

    let w = '01101';
    let i = 0, cur = 'q1', lastEdge = null;
    let hist = ['q1'];
    let running = false, acc = 0;

    function drawAutomaton() {
      const { ctx, w: cw, h: ch } = P.setup(cv);
      P.clear(ctx, cw, ch);
      const y = ch * 0.6;
      const states = [
        { id: 'q1', x: cw * 0.18, y, label: 'q_1', start: true },
        { id: 'q2', x: cw * 0.50, y, label: 'q_2' },
        { id: 'q3', x: cw * 0.82, y, label: 'q_3', accept: true },
      ];
      TC.automata.draw(ctx, { states, edges: EDGES },
        { active: [cur], activeEdge: lastEdge, radius: 24 });
      P.label(ctx, 12, 20, 'M_1', P.theme().comment, 'left');
    }

    function renderTape() {
      const tape = $('s1-tape');
      tape.innerHTML = '';
      if (!w.length) {
        const s = document.createElement('span');
        s.className = 'tape-hint';
        s.textContent = 'string vazia (ε): nenhum símbolo para ler';
        tape.appendChild(s);
        return;
      }
      for (let k = 0; k < w.length; k++) {
        const c = document.createElement('span');
        c.className = 'tape-cell' + (k < i ? ' done' : (k === i ? ' cur' : ''));
        c.textContent = w[k];
        tape.appendChild(c);
      }
    }

    function renderTrace() {
      let txt = SUB[hist[0]];
      for (let k = 1; k < hist.length; k++) {
        txt += ' →' + SUP[w[k - 1]] + ' ' + SUB[hist[k]];
      }
      $('s1-trace').textContent = txt;
    }

    function renderVerdict() {
      const v = $('s1-verdict');
      const error = TC.wordError(inp, '01');
      btnStep.disabled = btnRun.disabled = Boolean(error);
      if (error) {
        v.textContent = error;
        v.className = 'verdict bad';
        return;
      }
      if (i < w.length) { v.textContent = ''; v.className = 'verdict'; return; }
      const ok = ACCEPT.has(cur);
      v.textContent = ok
        ? 'Aceita (terminou em ' + SUB[cur] + ' ∈ F)'
        : 'Rejeita (terminou em ' + SUB[cur] + ' ∉ F)';
      v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    }

    function redraw() {
      drawAutomaton();
      renderTape();
      renderTrace();
      renderVerdict();
    }

    function stepOnce() {
      if (i >= w.length) return false;
      const sym = w[i];
      const nxt = DELTA[cur][sym];
      lastEdge = EDGE_OF[cur + '|' + sym];
      $('s1-rule').textContent = 'δ(' + SUB[cur] + ', ' + sym + ') = ' + SUB[nxt];
      hist.push(nxt);
      cur = nxt;
      i++;
      return true;
    }

    function stopRun() {
      running = false;
      TC.btnLabel(btnRun, 'play', 'Rodar');
      TC.stopTicker(tick);
    }

    function tick(dt) {
      acc += dt * STEPS_PER_SEC;
      while (acc >= 1) { acc -= 1; if (!stepOnce()) break; }
      redraw();
      if (i >= w.length) stopRun();
    }

    function resetSim() {
      stopRun();
      i = 0;
      cur = 'q1';
      lastEdge = null;
      hist = ['q1'];
      $('s1-rule').textContent = HINT;
      redraw();
    }

    function setInput(str) {
      w = str;
      inp.value = str;
      resetSim();
    }

    inp.addEventListener('input', () => setInput(inp.value));
    $('s1-preset-a').addEventListener('click', () => setInput('01101'));
    $('s1-preset-b').addEventListener('click', () => setInput('00101'));

    btnStep.addEventListener('click', () => {
      stopRun();
      stepOnce();
      redraw();
    });
    btnRun.addEventListener('click', () => {
      if (running) { stopRun(); return; }
      if (i >= w.length) { i = 0; cur = 'q1'; lastEdge = null; hist = ['q1']; }
      running = true;
      acc = 0;
      TC.btnLabel(btnRun, 'pause', 'Pausar');
      TC.startTicker(tick);
    });
    btnReset.addEventListener('click', resetSim);

    inp.value = w;
    $('s1-rule').textContent = HINT;
    redraw();
    P.onRedraw(redraw);
    P.observeResize(cv, drawAutomaton);
  }

  TC.sections.push({ name: 's1-afd', init });
})();
