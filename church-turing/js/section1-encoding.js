/* Seção 1: codificação binária de uma MT.
   Esquema da aula: δ(q_i, X_j) = (q_k, X_l, D_m) vira 0^i 1 0^j 1 0^k 1 0^l 1 0^m,
   com 11 como separador entre transições. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
  const stateName = (n) => 'q' + SUB[n];
  const symName = (n) => ['', '0', '1', '⊔'][n];
  const dirName = (n) => ['', 'E', 'D'][n];

  /* Grupos na ordem da fórmula: i, j, k, l, m, com classe de cor e descrição. */
  const GROUPS = [
    { key: 'i', cls: 'gi', show: (t) => stateName(t.i), tag: 'i' },
    { key: 'j', cls: 'gj', show: (t) => symName(t.j), tag: 'j' },
    { key: 'k', cls: 'gk', show: (t) => stateName(t.k), tag: 'k' },
    { key: 'l', cls: 'gl', show: (t) => symName(t.l), tag: 'l' },
    { key: 'm', cls: 'gm', show: (t) => dirName(t.m), tag: 'm' },
  ];

  /* MT do exemplo da aula: aceita cadeias terminadas em 0.
     q₁ inicial, q₂ aceita, q₃ rejeita, q₄ intermediário. */
  const MACHINE = [
    { i: 1, j: 1, k: 1, l: 1, m: 2 }, /* δ(q₁, 0) = (q₁, 0, D) */
    { i: 1, j: 2, k: 1, l: 2, m: 2 }, /* δ(q₁, 1) = (q₁, 1, D) */
    { i: 1, j: 3, k: 4, l: 3, m: 1 }, /* δ(q₁, ⊔) = (q₄, ⊔, E) */
    { i: 4, j: 1, k: 2, l: 1, m: 2 }, /* δ(q₄, 0) = (q₂, 0, D) */
    { i: 4, j: 2, k: 3, l: 2, m: 2 }, /* δ(q₄, 1) = (q₃, 1, D) */
  ];

  const zeros = (n) => '0'.repeat(n);
  const encode = (t) =>
    zeros(t.i) + '1' + zeros(t.j) + '1' + zeros(t.k) + '1' + zeros(t.l) + '1' + zeros(t.m);
  const deltaText = (t) =>
    'δ(' + stateName(t.i) + ', ' + symName(t.j) + ') = (' +
    stateName(t.k) + ', ' + symName(t.l) + ', ' + dirName(t.m) + ')';

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function init() {
    const $ = (id) => document.getElementById(id);
    const sels = {
      i: $('s1-sel-i'), j: $('s1-sel-j'), k: $('s1-sel-k'),
      l: $('s1-sel-l'), m: $('s1-sel-m'),
    };

    /* ── Codificador interativo ── */
    function currentTransition() {
      return {
        i: +sels.i.value, j: +sels.j.value, k: +sels.k.value,
        l: +sels.l.value, m: +sels.m.value,
      };
    }

    /* Revelação escalonada: os grupos aparecem um a um, da esquerda para a
       direita. Timers pendentes são cancelados a cada nova renderização para
       que trocas rápidas de seletor não pintem por cima do render mais novo. */
    let revealTimers = [];
    function cancelReveal() {
      revealTimers.forEach((id) => clearTimeout(id));
      revealTimers = [];
    }

    function renderEncoder() {
      cancelReveal();
      const t = currentTransition();
      $('s1-enc-delta').innerHTML = '';
      const head = el('span', null, 'Transição escolhida: ');
      const f = el('span', 'formula', deltaText(t));
      $('s1-enc-delta').append(head, f);

      const groups = $('s1-enc-groups');
      groups.innerHTML = '';
      const staged = [];
      GROUPS.forEach((g, idx) => {
        const box = el('span', 'enc-group ' + g.cls + ' enc-pending');
        box.appendChild(el('span', 'enc-bits', zeros(t[g.key])));
        box.appendChild(el('span', 'enc-tag', g.tag + ' = ' + t[g.key] + ' (' + g.show(t) + ')'));
        groups.appendChild(box);
        staged.push(box);
        if (idx < GROUPS.length - 1) {
          const sep = el('span', 'enc-group gsep enc-pending');
          sep.appendChild(el('span', 'enc-bits', '1'));
          sep.appendChild(el('span', 'enc-tag', 'sep'));
          groups.appendChild(sep);
          staged.push(sep);
        }
      });

      const T = encode(t);
      const str = $('s1-enc-str');
      str.innerHTML = '';
      str.classList.add('enc-pending');
      str.append(
        el('span', null, 'T = '),
        el('span', 'enc-mono', T),
        el('span', null, ' · ' + T.length + ' caracteres'),
      );
      staged.push(str);

      staged.forEach((node, idx) => {
        revealTimers.push(setTimeout(() => {
          node.classList.remove('enc-pending');
        }, 120 * idx));
      });
    }

    Object.values(sels).forEach((s) => s.addEventListener('change', renderEncoder));
    renderEncoder();

    /* ── Lista de transições da MT de exemplo ── */
    const machineBox = $('s1-machine');

    function makePart(g, text, mono) {
      const b = el('button', 'tm-part ' + g.cls, text);
      b.type = 'button';
      b.dataset.g = g.key;
      if (mono) b.classList.add('enc-mono');
      return b;
    }

    function buildRow(t) {
      const row = el('div', 'tm-row');
      row._pinned = null;

      /* Lado esquerdo: δ(qᵢ, Xⱼ) = (qₖ, Xₗ, Dₘ) com cada componente clicável. */
      const left = el('div', 'tm-delta');
      left.append(
        el('span', null, 'δ('),
        makePart(GROUPS[0], stateName(t.i)),
        el('span', null, ', '),
        makePart(GROUPS[1], symName(t.j)),
        el('span', null, ') = ('),
        makePart(GROUPS[2], stateName(t.k)),
        el('span', null, ', '),
        makePart(GROUPS[3], symName(t.l)),
        el('span', null, ', '),
        makePart(GROUPS[4], dirName(t.m)),
        el('span', null, ')'),
      );

      /* Lado direito: grupos unários separados por 1. */
      const right = el('div', 'tm-enc');
      GROUPS.forEach((g, idx) => {
        right.appendChild(makePart(g, zeros(t[g.key]), true));
        if (idx < GROUPS.length - 1) right.appendChild(el('span', 'tm-sep', '1'));
      });

      row.append(left, right);

      function setLit(gKey, on) {
        row.querySelectorAll('[data-g="' + gKey + '"]').forEach((p) => {
          p.classList.toggle('lit', on);
        });
      }
      row.querySelectorAll('.tm-part').forEach((part) => {
        const g = part.dataset.g;
        part.addEventListener('pointerenter', () => setLit(g, true));
        part.addEventListener('focus', () => setLit(g, true));
        part.addEventListener('pointerleave', () => { if (row._pinned !== g) setLit(g, false); });
        part.addEventListener('blur', () => { if (row._pinned !== g) setLit(g, false); });
        part.addEventListener('click', () => {
          if (row._pinned && row._pinned !== g) setLit(row._pinned, false);
          row._pinned = row._pinned === g ? null : g;
          setLit(g, row._pinned === g);
        });
      });
      return row;
    }

    MACHINE.forEach((t) => machineBox.appendChild(buildRow(t)));

    /* ── ⟨M⟩ completa: 11 T₁ 11 T₂ … 11 T₅ ── */
    const full = $('s1-full');
    let total = 0;
    MACHINE.forEach((t) => {
      const T = encode(t);
      full.appendChild(el('span', 'sep11', '11'));
      full.appendChild(el('span', null, T));
      total += 2 + T.length;
    });
    $('s1-count').textContent =
      '⟨M⟩ tem ' + total + ' caracteres: 5 transições codificadas, cada uma precedida pelo separador 11 (em vermelho).';
  }

  TC.sections.push({ name: 's1-encoding', init });
})();
