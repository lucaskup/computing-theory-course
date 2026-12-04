/* Seção 2: simulação por conjunto de estados do AFN N₁ dos slides.
   N₁ = (Q, Σ, δ, q₁, F), Q = {q₁,q₂,q₃,q₄}, Σ = {a,b}, F = {q₄}.
   δ: q₁,a→{q₁,q₂}; q₂,b→{q₁,q₃}; q₃,a→{q₄}; q₃,ε→{q₄}.
   Conforme o TikZ dos slides, q₄ não possui transições de saída. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const TRANS = {
    q1: { a: ['q1', 'q2'] },
    q2: { b: ['q1', 'q3'] },
    q3: { a: ['q4'], 'ε': ['q4'] },
    q4: {},
  };
  const ORDER = ['q1', 'q2', 'q3', 'q4'];
  const ACCEPT = new Set(['q4']);
  const SUB = { q1: 'q₁', q2: 'q₂', q3: 'q₃', q4: 'q₄' };
  const SUP = { a: 'ᵃ', b: 'ᵇ' };
  const STEPS_PER_SEC = 2;
  const HINT = 'Pressione "Um passo" para consumir um símbolo, ou "Rodar".';

  const EDGES = [
    { from: 'q1', to: 'q1', label: 'a' },
    { from: 'q1', to: 'q2', label: 'a', bend: -24 },
    { from: 'q2', to: 'q1', label: 'b', bend: -24 },
    { from: 'q2', to: 'q3', label: 'b', labelSide: -1 },
    { from: 'q3', to: 'q4', label: 'a, ε', labelSide: -1 },
  ];

  function closure(set) {
    const out = new Set(set);
    const stack = Array.from(set);
    while (stack.length) {
      const q = stack.pop();
      for (const r of (TRANS[q]['ε'] || [])) {
        if (!out.has(r)) { out.add(r); stack.push(r); }
      }
    }
    return out;
  }

  function move(set, sym) {
    const out = new Set();
    for (const q of set) {
      for (const r of (TRANS[q][sym] || [])) out.add(r);
    }
    return out;
  }

  function fmt(set) {
    if (!set.size) return '∅';
    return '{' + ORDER.filter((q) => set.has(q)).map((q) => SUB[q]).join(', ') + '}';
  }

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cv = $('s2-canvas');
    const inp = $('s2-input');
    const btnStep = $('s2-step'), btnRun = $('s2-run'), btnReset = $('s2-reset');

    let w = 'ab';
    let i = 0;
    let S = closure(new Set(['q1']));
    let hist = [fmt(S)];
    let running = false, acc = 0;

    function drawAutomaton() {
      const { ctx, w: cw, h: ch } = P.setup(cv);
      P.clear(ctx, cw, ch);
      const y = ch * 0.6;
      const states = [
        { id: 'q1', x: cw * 0.12, y, label: 'q_1', start: true },
        { id: 'q2', x: cw * 0.37, y, label: 'q_2' },
        { id: 'q3', x: cw * 0.63, y, label: 'q_3' },
        { id: 'q4', x: cw * 0.88, y, label: 'q_4', accept: true },
      ];
      TC.automata.draw(ctx, { states, edges: EDGES },
        { active: Array.from(S), radius: 22 });
      P.label(ctx, 12, 20, 'N_1', P.theme().comment, 'left');
    }

    function renderTape() {
      const tape = $('s2-tape');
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
      let txt = hist[0];
      for (let k = 1; k < hist.length; k++) {
        txt += ' →' + SUP[w[k - 1]] + ' ' + hist[k];
      }
      $('s2-trace').textContent = txt;
    }

    function renderVerdict() {
      const v = $('s2-verdict');
      const error = TC.wordError(inp, 'ab');
      btnStep.disabled = btnRun.disabled = Boolean(error);
      if (error) {
        v.textContent = error;
        v.className = 'verdict bad';
        return;
      }
      if (i < w.length) { v.textContent = ''; v.className = 'verdict'; return; }
      const inter = ORDER.filter((q) => S.has(q) && ACCEPT.has(q));
      const ok = inter.length > 0;
      if (ok) {
        v.textContent = 'Aceita (' + fmt(S) + ' ∩ F = {q₄} ≠ ∅)';
      } else if (S.size) {
        v.textContent = 'Rejeita (' + fmt(S) + ' ∩ F = ∅)';
      } else {
        v.textContent = 'Rejeita (conjunto vazio: nenhum caminho sobreviveu)';
      }
      v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    }

    function redraw() {
      drawAutomaton();
      $('s2-set').textContent = fmt(S);
      renderTape();
      renderTrace();
      renderVerdict();
    }

    function stepOnce() {
      if (i >= w.length) return false;
      const sym = w[i];
      const mv = move(S, sym);
      const cl = closure(mv);
      let txt = 'δ(' + fmt(S) + ', ' + sym + ') = ' + fmt(mv);
      if (cl.size !== mv.size) txt += '  →ε  fecho-ε = ' + fmt(cl);
      $('s2-rule').textContent = txt;
      S = cl;
      hist.push(fmt(S));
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

    function resetState() {
      i = 0;
      S = closure(new Set(['q1']));
      hist = [fmt(S)];
    }

    function resetSim() {
      stopRun();
      resetState();
      $('s2-rule').textContent = HINT;
      redraw();
    }

    function setInput(str) {
      w = str;
      inp.value = str;
      resetSim();
    }

    inp.addEventListener('input', () => setInput(inp.value));
    $('s2-preset-ab').addEventListener('click', () => setInput('ab'));
    $('s2-preset-aa').addEventListener('click', () => setInput('aa'));
    $('s2-preset-aba').addEventListener('click', () => setInput('aba'));
    $('s2-preset-abb').addEventListener('click', () => setInput('abb'));

    btnStep.addEventListener('click', () => {
      stopRun();
      stepOnce();
      redraw();
    });
    btnRun.addEventListener('click', () => {
      if (running) { stopRun(); return; }
      if (i >= w.length) resetState();
      running = true;
      acc = 0;
      TC.btnLabel(btnRun, 'pause', 'Pausar');
      TC.startTicker(tick);
    });
    btnReset.addEventListener('click', resetSim);

    inp.value = w;
    $('s2-rule').textContent = HINT;
    redraw();
    P.onRedraw(redraw);
    P.observeResize(cv, drawAutomaton);
  }

  TC.sections.push({ name: 's2-afn', init });
})();
