/* Seção 1: derivações mais à esquerda passo a passo em G₁ e G₂, com a
   árvore de parse desenhada em canvas. O layout tidy-tree (folhas em x
   sequenciais na linha de base, pais centrados sobre os filhos) fica
   exposto em TC.tree e é reutilizado pela seção 2. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* ── Tidy-tree: mede profundidade, posiciona folhas e centra os pais ── */
  function layout(root, w, h) {
    const leaves = [];
    let maxDepth = 0;
    (function meas(n, d) {
      n.depth = d;
      if (d > maxDepth) maxDepth = d;
      if (!n.children || n.children.length === 0) { leaves.push(n); return; }
      for (const c of n.children) meas(c, d + 1);
    })(root, 0);
    const k = leaves.length;
    const sp = k > 1 ? Math.min(72, (w - 60) / (k - 1)) : 0;
    for (let i = 0; i < k; i++) leaves[i].x = w / 2 + (i - (k - 1) / 2) * sp;
    const top = 20;
    const rowH = maxDepth > 0 ? Math.min(52, (h - 44) / maxDepth) : 0;
    (function place(n) {
      if (!n.children || n.children.length === 0) {
        n.y = top + maxDepth * rowH; /* folhas na linha de base, estilo Sipser */
        return n.x;
      }
      let s = 0;
      for (const c of n.children) s += place(c);
      n.x = s / n.children.length;
      n.y = top + n.depth * rowH;
      return n.x;
    })(root);
  }

  function draw(ctx, root, opts) {
    opts = opts || {};
    const t = TC.plot.theme();
    ctx.lineWidth = 1;
    ctx.strokeStyle = t.comment;
    ctx.globalAlpha = 0.55;
    (function edges(n) {
      if (!n.children) return;
      for (const c of n.children) {
        ctx.beginPath();
        ctx.moveTo(n.x, n.y + 5);
        ctx.lineTo(c.x, c.y - 13);
        ctx.stroke();
        edges(c);
      }
    })(root);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    (function nodes(n) {
      const hl = n === opts.highlight;
      ctx.font = (hl ? 'bold ' : '') + '12.5px sans-serif';
      ctx.fillStyle = n.sym === 'ε' ? t.comment : (n.isVar ? (hl ? t.orange : t.purple) : t.cyan);
      ctx.fillText(n.sym, n.x, n.y);
      if (n.children) for (const c of n.children) nodes(c);
    })(root);
    ctx.textAlign = 'left';
  }

  TC.tree = { layout, draw };

  /* ── Gramáticas da aula ── */
  const GRAMMARS = {
    g1: {
      start: 'A',
      vars: ['A', 'B'],
      prods: [
        { lhs: 'A', rhs: ['0', 'A', '1'] },
        { lhs: 'A', rhs: ['B'] },
        { lhs: 'B', rhs: ['#'] },
      ],
    },
    g2: {
      start: 'S',
      vars: ['S'],
      prods: [
        { lhs: 'S', rhs: ['a', 'S', 'b'] },
        { lhs: 'S', rhs: ['S', 'S'] },
        { lhs: 'S', rhs: [] }, /* S → ε */
      ],
    },
  };
  const MAX_SYMBOLS = 24;
  const PRESET_SEQ = [0, 0, 0, 1, 2]; /* A ⇒ 0A1 ⇒ 00A11 ⇒ 000A111 ⇒ 000B111 ⇒ 000#111 */

  function prodLabel(p) {
    return p.lhs + ' → ' + (p.rhs.length ? p.rhs.join('') : 'ε');
  }

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cv = $('s1-tree');
    const elForm = $('s1-form'), elProds = $('s1-prods');
    const elHist = $('s1-history'), elReadout = $('s1-readout');
    const btnPreset = $('s1-preset'), btnReset = $('s1-reset');
    const tabG1 = $('s1-tab-g1'), tabG2 = $('s1-tab-g2');

    let gkey = 'g1';
    let root = null, leaves = [], hist = [];
    let animating = false, animAcc = 0, animIdx = 0;

    const G = () => GRAMMARS[gkey];
    const mkNode = (sym, isVar) => ({ sym, isVar, children: null });

    function reset() {
      root = mkNode(G().start, true);
      leaves = [root];
      hist = [G().start];
    }

    const leftmostVar = () => leaves.find((l) => l.isVar) || null;
    const formLen = () => leaves.filter((l) => l.sym !== 'ε').length;

    function formStr() {
      const s = leaves.filter((l) => l.sym !== 'ε').map((l) => l.sym).join('');
      return s || 'ε';
    }

    /* Aplica a produção p na variável mais à esquerda (derivação mais à esquerda). */
    function apply(p) {
      const i = leaves.findIndex((l) => l.isVar);
      if (i < 0 || leaves[i].sym !== p.lhs) return;
      const kids = p.rhs.length
        ? p.rhs.map((sym) => mkNode(sym, G().vars.indexOf(sym) >= 0))
        : [mkNode('ε', false)];
      leaves[i].children = kids;
      leaves.splice.apply(leaves, [i, 1].concat(kids));
      hist.push(formStr());
    }

    function renderForm() {
      const lm = leftmostVar();
      let html = '';
      let shown = 0;
      for (const l of leaves) {
        if (l.sym === 'ε') continue;
        const cls = l === lm ? 'lv' : (l.isVar ? 'var' : '');
        html += cls ? '<span class="' + cls + '">' + l.sym + '</span>' : l.sym;
        shown++;
      }
      elForm.innerHTML = shown ? html : 'ε';
    }

    function renderProds() {
      elProds.innerHTML = '';
      const lm = leftmostVar();
      if (!lm) {
        const span = document.createElement('span');
        span.className = 'readout';
        span.textContent = 'cadeia de terminais concluída ✓';
        elProds.appendChild(span);
        return;
      }
      const capped = formLen() >= MAX_SYMBOLS;
      for (const p of G().prods) {
        if (p.lhs !== lm.sym) continue;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ctl';
        b.textContent = prodLabel(p);
        /* No limite, só ficam bloqueadas as produções que aumentam a forma
           sentencial; as demais permitem concluir a derivação. */
        const grows = p.rhs.length > 1;
        b.disabled = animating || (capped && grows);
        if (capped && grows) b.title = 'limite de ' + MAX_SYMBOLS + ' símbolos atingido';
        b.addEventListener('click', () => { apply(p); render(); });
        elProds.appendChild(b);
      }
    }

    function renderHistory() {
      elHist.textContent = hist.join(' ⇒ ');
    }

    function renderReadout() {
      const lm = leftmostVar();
      const capped = formLen() >= MAX_SYMBOLS && lm;
      let cue = '';
      if (capped) cue = ' · limite de ' + MAX_SYMBOLS + ' atingido: conclua com as produções que não aumentam a forma';
      else if (lm && !animating) cue = ' · escolha uma produção acima';
      elReadout.textContent = 'passos: ' + (hist.length - 1) +
        ' · símbolos: ' + formLen() + cue;
    }

    function drawTree() {
      const { ctx, w, h } = P.setup(cv);
      P.clear(ctx, w, h);
      layout(root, w, h);
      draw(ctx, root, { highlight: leftmostVar() });
    }

    function render() {
      renderForm();
      renderProds();
      renderHistory();
      renderReadout();
      drawTree();
    }

    /* ── Animação do preset 000#111 (acumulador sobre o ticker compartilhado) ── */
    function stopAnim() {
      animating = false;
      TC.stopTicker(animTick);
    }
    function animTick(dt) {
      animAcc += dt;
      while (animAcc >= 0.85 && animIdx < PRESET_SEQ.length) {
        animAcc -= 0.85;
        apply(GRAMMARS.g1.prods[PRESET_SEQ[animIdx++]]);
        render();
      }
      if (animIdx >= PRESET_SEQ.length) { stopAnim(); render(); }
    }

    function setGrammar(key) {
      stopAnim();
      gkey = key;
      tabG1.classList.toggle('active', key === 'g1');
      tabG2.classList.toggle('active', key === 'g2');
      btnPreset.classList.toggle('hidden', key !== 'g1');
      reset();
      render();
    }

    tabG1.addEventListener('click', () => setGrammar('g1'));
    tabG2.addEventListener('click', () => setGrammar('g2'));
    btnReset.addEventListener('click', () => { stopAnim(); reset(); render(); });
    btnPreset.addEventListener('click', () => {
      stopAnim();
      reset();
      animating = true;
      animAcc = 0.6; /* primeiro passo quase imediato */
      animIdx = 0;
      render();
      TC.startTicker(animTick);
    });

    reset();
    render();
    P.onRedraw(drawTree);
    P.observeResize(cv, drawTree);
  }

  TC.sections.push({ name: 's1-derivacoes', init });
})();
