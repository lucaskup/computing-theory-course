/* Seção 2: ambiguidade. As duas árvores de parse de G₄ para a + a × a
   (estruturas fixas, conforme o slide) e a árvore única de G₃, com um
   widget de interpretação que avalia cada árvore para a = 2..9, mais um
   passo a passo das duas derivações mais à esquerda de a + a × a em G₄
   (linhas fixas, um passo ⇒ por clique, lado a lado).
   Reutiliza TC.tree definido na seção 1. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const E = '⟨EXPR⟩', T = '⟨TERM⟩', F = '⟨FACTOR⟩';
  function N(sym) {
    const ch = Array.prototype.slice.call(arguments, 1);
    return { sym, isVar: sym.charAt(0) === '⟨', children: ch.length ? ch : null };
  }

  /* G₄, árvore 1: o × no topo, agrupa (a + a) primeiro. */
  const tree1 = () => N(E,
    N(E, N(E, N('a')), N('+'), N(E, N('a'))),
    N('×'),
    N(E, N('a')));

  /* G₄, árvore 2: o + no topo, agrupa (a × a) primeiro. */
  const tree2 = () => N(E,
    N(E, N('a')),
    N('+'),
    N(E, N(E, N('a')), N('×'), N(E, N('a'))));

  /* G₃, árvore única: ⟨TERM⟩ obriga × antes de +. */
  const tree3 = () => N(E,
    N(E, N(T, N(F, N('a')))),
    N('+'),
    N(T, N(T, N(F, N('a'))), N('×'), N(F, N('a'))));

  /* As duas derivações mais à esquerda de a + a × a em G₄, uma linha por
     forma sentencial; cada linha resulta de uma única substituição da
     variável ⟨EXPR⟩ mais à esquerda da linha anterior. D1 gera a árvore 1
     (× no topo) e D2 gera a árvore 2 (+ no topo). */
  const D1 = [
    [E],
    [E, '×', E],
    [E, '+', E, '×', E],
    ['a', '+', E, '×', E],
    ['a', '+', 'a', '×', E],
    ['a', '+', 'a', '×', 'a'],
  ];
  const D2 = [
    [E],
    [E, '+', E],
    ['a', '+', E],
    ['a', '+', E, '×', E],
    ['a', '+', 'a', '×', E],
    ['a', '+', 'a', '×', 'a'],
  ];

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cvA = $('s2-tree-a'), cvB = $('s2-tree-b');
    const boxB = $('s2-box-b');
    const capA = $('s2-cap-a'), capB = $('s2-cap-b');
    const slider = $('s2-a'), sliderVal = $('s2-a-val');
    const elEval = $('s2-eval');
    const tabG4 = $('s2-tab-g4'), tabG3 = $('s2-tab-g3');
    const derivBox = $('s2-deriv-box');
    const elD1 = $('s2-deriv-1'), elD2 = $('s2-deriv-2');
    const btnDStep = $('s2-deriv-step'), btnDReset = $('s2-deriv-reset');
    const elDReadout = $('s2-deriv-readout');

    let mode = 'g4';
    let a = +slider.value;
    let dstep = 0; /* passos revelados no par de derivações */

    function drawOne(cv, mk) {
      const { ctx, w, h } = P.setup(cv);
      P.clear(ctx, w, h);
      const root = mk();
      TC.tree.layout(root, w, h);
      TC.tree.draw(ctx, root);
    }

    function redraw() {
      drawOne(cvA, mode === 'g4' ? tree1 : tree3);
      if (mode === 'g4') drawOne(cvB, tree2);
    }

    function renderEval() {
      const v1 = (a + a) * a;
      const v2 = a + a * a;
      if (mode === 'g4') {
        elEval.innerHTML =
          'Interpretação com <span class="formula">a = ' + a + '</span>: ' +
          'a árvore 1 avalia <span class="formula">(a + a) × a = ' + v1 + '</span>, ' +
          'a árvore 2 avalia <span class="formula">a + (a × a) = ' + v2 + '</span>. ' +
          'A mesma cadeia <span class="formula">a + a × a</span> recebe dois significados distintos.';
      } else {
        elEval.innerHTML =
          'Interpretação com <span class="formula">a = ' + a + '</span>: ' +
          'a única árvore de <span class="formula">G₃</span> avalia ' +
          '<span class="formula">a + (a × a) = ' + v2 + '</span>. ' +
          'Sem ambiguidade, existe um único valor possível.';
      }
    }

    /* Uma linha da derivação: destaca a variável mais à esquerda, que é a
       substituída no passo seguinte. */
    function derivLine(tokens, first) {
      let pending = true;
      const parts = tokens.map((s) => {
        if (s === E && pending) {
          pending = false;
          return '<span class="lv">' + s + '</span>';
        }
        return s;
      });
      return '<div>' + (first ? '' : '⇒ ') + parts.join(' ') + '</div>';
    }

    function renderDeriv() {
      let h1 = '', h2 = '';
      for (let i = 0; i <= dstep; i++) {
        h1 += derivLine(D1[i], i === 0);
        h2 += derivLine(D2[i], i === 0);
      }
      elD1.innerHTML = h1;
      elD2.innerHTML = h2;
      const total = D1.length - 1;
      const done = dstep >= total;
      btnDStep.disabled = done;
      let cue;
      if (done) cue = ' · duas derivações mais à esquerda distintas ✓';
      else if (dstep === 1) cue = ' · elas divergem já neste passo · clique ⏭ Próximo passo';
      else cue = ' · clique ⏭ Próximo passo';
      elDReadout.textContent = 'passo ' + dstep + ' de ' + total + cue;
    }

    function setMode(m) {
      mode = m;
      tabG4.classList.toggle('active', m === 'g4');
      tabG3.classList.toggle('active', m === 'g3');
      boxB.classList.toggle('hidden', m !== 'g4');
      derivBox.classList.toggle('hidden', m !== 'g4');
      if (m === 'g4') {
        capA.textContent = 'Árvore 1 de G₄: agrupa (a + a) primeiro, leitura (a + a) × a';
        capB.textContent = 'Árvore 2 de G₄: agrupa (a × a) primeiro, leitura a + (a × a)';
      } else {
        capA.textContent = 'Árvore única de G₃ para a + a × a: ⟨TERM⟩ agrupa a × a antes da soma';
      }
      redraw();
      renderEval();
    }

    tabG4.addEventListener('click', () => setMode('g4'));
    tabG3.addEventListener('click', () => setMode('g3'));
    slider.addEventListener('input', () => {
      a = +slider.value;
      sliderVal.textContent = String(a);
      renderEval();
    });
    btnDStep.addEventListener('click', () => {
      if (dstep < D1.length - 1) { dstep++; renderDeriv(); }
    });
    btnDReset.addEventListener('click', () => { dstep = 0; renderDeriv(); });

    setMode('g4');
    renderDeriv();
    P.onRedraw(redraw);
    P.observeResize(cvA, redraw);
    P.observeResize(cvB, redraw);
  }

  TC.sections.push({ name: 's2-ambiguidade', init });
})();
