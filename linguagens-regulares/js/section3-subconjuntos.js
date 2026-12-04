/* Seção 3: construção de subconjuntos (AFN → AFD), exemplo dos slides.
   AFN: estados {1,2,3}, inicial 1, F = {1};
   arestas: 1,b→2; 2,a→{2,3}; 2,b→3; 3,a→1; 1,ε→3.
   O AFD equivalente é COMPUTADO em tempo de execução pela construção de
   subconjuntos com fecho-ε; os seis subconjuntos alcançáveis recebem
   posições fixas iguais às do diagrama dos slides. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const NTRANS = {
    '1': { b: ['2'], 'ε': ['3'] },
    '2': { a: ['2', '3'], b: ['3'] },
    '3': { a: ['1'] },
  };
  const NSTATES = ['1', '2', '3'];
  const NSTART = '1';
  const NACCEPT = new Set(['1']);
  const SYMS = ['a', 'b'];
  const SUP = { a: 'ᵃ', b: 'ᵇ' };
  const STEPS_PER_SEC = 2;

  function closure(set) {
    const out = new Set(set);
    const stack = Array.from(set);
    while (stack.length) {
      const q = stack.pop();
      for (const r of ((NTRANS[q] || {})['ε'] || [])) {
        if (!out.has(r)) { out.add(r); stack.push(r); }
      }
    }
    return out;
  }

  function move(set, sym) {
    const out = new Set();
    for (const q of set) {
      for (const r of ((NTRANS[q] || {})[sym] || [])) out.add(r);
    }
    return out;
  }

  /* Chave canônica de um subconjunto: '1,3'; '' representa ∅. */
  function key(set) {
    return NSTATES.filter((q) => set.has(q)).join(',');
  }
  function fmtKey(k) {
    return k === '' ? '∅' : '{' + k + '}';
  }
  function setOf(k) {
    return new Set(k === '' ? [] : k.split(','));
  }

  /* Construção de subconjuntos: BFS pelos subconjuntos alcançáveis. */
  function buildDfa() {
    const start = key(closure(new Set([NSTART])));
    const table = {};
    const queue = [start];
    while (queue.length) {
      const k = queue.shift();
      if (table[k]) continue;
      table[k] = {};
      for (const sym of SYMS) {
        const nk = key(closure(move(setOf(k), sym)));
        table[k][sym] = nk;
        if (!table[nk]) queue.push(nk);
      }
    }
    return { start, table };
  }

  const DFA = buildDfa();

  /* Posições fixas (frações do canvas), espelhando o diagrama dos slides:
     linha de cima {1,3}, {3}, ∅; linha de baixo {2}, {2,3}, {1,2,3}. */
  const DPOS = {
    '1,3': [0.16, 0.26],
    '3': [0.50, 0.26],
    '': [0.84, 0.26],
    '2': [0.16, 0.74],
    '2,3': [0.50, 0.74],
    '1,2,3': [0.84, 0.74],
  };
  /* Ajustes visuais por aresta 'origem>destino' (laço, curvatura, lado do rótulo). */
  const DLAYOUT = {
    '1,3>1,3': { loopAngle: -Math.PI / 2 },
    '>': { loopAngle: -Math.PI / 2 },
    '1,2,3>1,2,3': { loopAngle: Math.PI / 2 },
    '3>': { labelSide: -1 },
    '2,3>1,2,3': { bend: 12 },
    '1,2,3>2,3': { bend: 12 },
    '2,3>3': { labelSide: 1 },
  };

  /* Arestas do AFD: transições agrupadas por (origem, destino). */
  const DEDGES = (function () {
    const groups = {};
    for (const k of Object.keys(DFA.table)) {
      for (const sym of SYMS) {
        const gk = k + '>' + DFA.table[k][sym];
        (groups[gk] = groups[gk] || []).push(sym);
      }
    }
    return Object.keys(groups).map((gk) => {
      const sep = gk.indexOf('>');
      const e = {
        from: gk.slice(0, sep),
        to: gk.slice(sep + 1),
        label: groups[gk].join(', '),
      };
      return Object.assign(e, DLAYOUT[gk] || {});
    });
  })();

  /* Índice em DEDGES da aresta usada por (estado do AFD, símbolo). */
  const DEDGE_OF = (function () {
    const map = {};
    for (const k of Object.keys(DFA.table)) {
      for (const sym of SYMS) {
        const to = DFA.table[k][sym];
        map[k + '|' + sym] = DEDGES.findIndex((e) => e.from === k && e.to === to);
      }
    }
    return map;
  })();

  /* Arestas do AFN, no triângulo do slide: 1 no topo, 2 e 3 embaixo. */
  const NEDGES = [
    { from: '1', to: '2', label: 'b', bend: 12 },
    { from: '2', to: '2', label: 'a', loopAngle: Math.PI },
    { from: '2', to: '3', label: 'a, b' },
    { from: '3', to: '1', label: 'a', bend: 16 },
    { from: '1', to: '3', label: 'ε', bend: 16 },
  ];

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cvN = $('s3-nfa'), cvD = $('s3-dfa');
    const inp = $('s3-input');
    const btnStep = $('s3-step'), btnRun = $('s3-run'), btnReset = $('s3-reset');

    let w = 'baa';
    let i = 0;
    let S = closure(new Set([NSTART]));
    let D = DFA.start;
    let lastEdge = null;
    let hist = [fmtKey(D)];
    let running = false, acc = 0;

    function drawNfa() {
      const { ctx, w: cw, h: ch } = P.setup(cvN);
      P.clear(ctx, cw, ch);
      const states = [
        { id: '1', x: cw * 0.50, y: ch * 0.24, label: '1', start: true, startAngle: -Math.PI / 2, accept: true },
        { id: '2', x: cw * 0.22, y: ch * 0.74, label: '2' },
        { id: '3', x: cw * 0.78, y: ch * 0.74, label: '3' },
      ];
      TC.automata.draw(ctx, { states, edges: NEDGES },
        { active: Array.from(S), radius: 22 });
      P.label(ctx, 12, 20, 'AFN', P.theme().comment, 'left');
    }

    function drawDfa() {
      const { ctx, w: cw, h: ch } = P.setup(cvD);
      P.clear(ctx, cw, ch);
      const states = Object.keys(DFA.table).map((k) => {
        const pos = DPOS[k] || [0.5, 0.5];
        return {
          id: k,
          x: cw * pos[0],
          y: ch * pos[1],
          label: fmtKey(k),
          accept: setOf(k).has('1'),
          start: k === DFA.start,
        };
      });
      TC.automata.draw(ctx, { states, edges: DEDGES },
        { active: [D], activeEdge: lastEdge, radius: 27 });
      P.label(ctx, 12, 20, 'AFD', P.theme().comment, 'left');
    }

    function renderTape() {
      const tape = $('s3-tape');
      tape.innerHTML = '';
      if (!w.length) {
        const s = document.createElement('span');
        s.className = 'tape-hint';
        s.textContent = 'string vazia (ε): o veredicto depende só do estado inicial';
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
      $('s3-trace').textContent = txt;
    }

    function renderMap() {
      $('s3-map').textContent =
        'conjunto ativo do AFN ' + fmtKey(key(S)) + ' = estado do AFD ' + fmtKey(D);
    }

    function renderVerdict() {
      const v = $('s3-verdict');
      const error = TC.wordError(inp, 'ab');
      btnStep.disabled = btnRun.disabled = Boolean(error);
      if (error) {
        v.textContent = error;
        v.className = 'verdict bad';
        return;
      }
      if (i < w.length) { v.textContent = ''; v.className = 'verdict'; return; }
      const ok = setOf(D).has('1');
      v.textContent = ok
        ? 'Aceita (' + fmtKey(D) + ' contém 1, logo ' + fmtKey(D) + ' ∈ F′)'
        : 'Rejeita (' + fmtKey(D) + ' não contém 1, logo ' + fmtKey(D) + ' ∉ F′)';
      v.className = 'verdict ' + (ok ? 'ok' : 'bad');
    }

    function redraw() {
      drawNfa();
      drawDfa();
      renderTape();
      renderTrace();
      renderMap();
      renderVerdict();
    }

    function stepOnce() {
      if (i >= w.length) return false;
      const sym = w[i];
      S = closure(move(S, sym));
      lastEdge = DEDGE_OF[D + '|' + sym];
      D = DFA.table[D][sym];
      hist.push(fmtKey(D));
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
      S = closure(new Set([NSTART]));
      D = DFA.start;
      lastEdge = null;
      hist = [fmtKey(D)];
    }

    function resetSim() {
      stopRun();
      resetState();
      redraw();
    }

    function setInput(str) {
      w = str;
      inp.value = str;
      resetSim();
    }

    inp.addEventListener('input', () => setInput(inp.value));
    $('s3-preset-baa').addEventListener('click', () => setInput('baa'));
    $('s3-preset-bab').addEventListener('click', () => setInput('bab'));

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
    redraw();
    P.onRedraw(redraw);
    P.observeResize(cvN, drawNfa);
    P.observeResize(cvD, drawDfa);
  }

  TC.sections.push({ name: 's3-subconjuntos', init });
})();
