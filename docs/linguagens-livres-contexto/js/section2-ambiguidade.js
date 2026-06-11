/* Seção 2: ambiguidade. As duas árvores de parse de G₄ para a + a × a
   (estruturas fixas, conforme o slide) e a árvore única de G₃, com um
   widget de interpretação que avalia cada árvore para a = 1..9.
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

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cvA = $('s2-tree-a'), cvB = $('s2-tree-b');
    const boxB = $('s2-box-b');
    const capA = $('s2-cap-a'), capB = $('s2-cap-b');
    const slider = $('s2-a'), sliderVal = $('s2-a-val');
    const elEval = $('s2-eval');
    const tabG4 = $('s2-tab-g4'), tabG3 = $('s2-tab-g3');

    let mode = 'g4';
    let a = +slider.value;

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

    function setMode(m) {
      mode = m;
      tabG4.classList.toggle('active', m === 'g4');
      tabG3.classList.toggle('active', m === 'g3');
      boxB.classList.toggle('hidden', m !== 'g4');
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

    setMode('g4');
    P.onRedraw(redraw);
    P.observeResize(cvA, redraw);
    P.observeResize(cvB, redraw);
  }

  TC.sections.push({ name: 's2-ambiguidade', init });
})();
