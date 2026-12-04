/* Seção 3: o jogo do bombeamento para B = {0ⁿ1ⁿ | n ≥ 0}.
   w = 0ᵖ1ᵖ é decomposta em w = xyz com |xy| ≤ p e |y| ≥ 1 (sliders),
   e xyⁱz é renderizada com as cópias de y agrupadas. Como |xy| ≤ p,
   y contém apenas o símbolo a, e qualquer i ≠ 1 sai da linguagem. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const SUP = ['⁰', '¹', '²', '³', '⁴'];

  function init() {
    const $ = (id) => document.getElementById(id);
    const slP = $('s3-p'), slX = $('s3-x'), slY = $('s3-y'), slI = $('s3-i');
    const cellsW = $('s3-w'), legend = $('s3-legend');
    const pumped = $('s3-pumped'), pumpedLabel = $('s3-pumped-label');
    const counts = $('s3-counts'), verdictEl = $('s3-verdict');
    const challengeEl = $('s3-challenge');
    const btnAdv = $('s3-adversary');

    let challenge = false;

    const p = () => +slP.value;
    const lx = () => +slX.value;
    const ly = () => +slY.value;
    const it = () => +slI.value;

    /* Mantém 0 ≤ |x| ≤ p−1, 1 ≤ |y| e |xy| ≤ p, ajustando os limites dos sliders. */
    function clamp() {
      slX.max = String(p() - 1);
      if (lx() > p() - 1) slX.value = String(p() - 1);
      slY.max = String(p() - lx());
      if (ly() > p() - lx()) slY.value = String(p() - lx());
      if (ly() < 1) slY.value = '1';
    }

    function cell(ch, cls) {
      const el = document.createElement('span');
      el.className = 'pump-cell ' + cls;
      el.textContent = ch;
      return el;
    }

    /* Pedaços da decomposição: x e y só contêm 0 (pois |xy| ≤ p ≤ #0). */
    function pieces() {
      const P = p(), X = lx(), Y = ly();
      const w = '0'.repeat(P) + '1'.repeat(P);
      return { x: w.slice(0, X), y: w.slice(X, X + Y), z: w.slice(X + Y) };
    }

    function renderW() {
      const { x, y, z } = pieces();
      cellsW.innerHTML = '';
      for (const ch of x) cellsW.appendChild(cell(ch, 'cell-x'));
      for (const ch of y) cellsW.appendChild(cell(ch, 'cell-y'));
      for (const ch of z) cellsW.appendChild(cell(ch, 'cell-z'));
      legend.innerHTML =
        '<span class="lg-x">x = ' + (x || 'ε') + '</span> · ' +
        '<span class="lg-y">y = ' + y + '</span> · ' +
        '<span class="lg-z">z = ' + (z || 'ε') + '</span>' +
        ' &nbsp;(|xy| = ' + (x.length + y.length) + ' ≤ p = ' + p() + ', |y| = ' + y.length + ' ≥ 1)';
    }

    function renderPumped() {
      const { x, y, z } = pieces();
      const i = it();
      pumpedLabel.innerHTML = 'String bombeada xy<sup>' + i +
        '</sup>z (cada cópia de y aparece agrupada):';
      pumped.innerHTML = '';
      for (const ch of x) pumped.appendChild(cell(ch, 'cell-x'));
      if (i === 0) {
        const eps = document.createElement('span');
        eps.className = 'pump-eps';
        eps.textContent = 'ε';
        eps.title = 'y⁰ = ε';
        pumped.appendChild(eps);
      }
      for (let k = 0; k < i; k++) {
        const group = document.createElement('span');
        group.className = 'pump-group';
        for (const ch of y) group.appendChild(cell(ch, 'cell-y'));
        pumped.appendChild(group);
      }
      for (const ch of z) pumped.appendChild(cell(ch, 'cell-z'));

      const s = x + y.repeat(i) + z;
      let na = 0, nb = 0;
      for (const ch of s) { if (ch === '0') na++; else nb++; }
      counts.textContent = '#0 = ' + na + ', #1 = ' + nb;

      /* xyⁱz ∈ B ⇔ a string tem a forma 0ᵐ1ᵐ. */
      const inA = /^0*1*$/.test(s) && na === nb;
      const tag = 'xy' + SUP[i] + 'z';
      verdictEl.innerHTML = inA
        ? '<span class="verdict-ok">' + tag + ' ∈ B ✓ (i = ' + i + ' preserva #0 = #1)</span>'
        : '<span class="verdict-bad">' + tag + ' ∉ B ✗ (' +
          (na > nb ? 'mais 0s do que 1s' : 'menos 0s do que 1s') + ')</span>';

      if (challenge) {
        challengeEl.innerHTML = inA
          ? 'Desafio: o adversário escolheu esta decomposição. Mova o slider de ' +
            '<span class="formula">i</span> e encontre um valor que produza uma string fora de B.'
          : '<span class="celebrate">' + TC.icon('check') + ' Com i = ' + i + ', a cadeia sai de B.</span> ' +
            'Em qualquer decomposição válida, |xy| ≤ p mantém y no bloco de zeros e |y| ≥ 1 garante que ele contém pelo menos um zero. ' +
            'Escolher i = 0 sempre remove zeros e preserva os p uns. Logo, B não é regular.';
      } else if (inA) {
        challengeEl.textContent = 'Com i = ' + i + ' a string continua em B, mas isso não basta: ' +
          'experimente i = 0 ou i = 2 para ver xyⁱz sair da linguagem.';
      } else {
        challengeEl.textContent = '';
      }
    }

    function render() {
      clamp();
      $('s3-p-val').textContent = slP.value;
      $('s3-x-val').textContent = slX.value;
      $('s3-y-val').textContent = slY.value;
      $('s3-i-val').textContent = slI.value;
      renderW();
      renderPumped();
    }

    slP.addEventListener('input', () => { challenge = false; render(); });
    slX.addEventListener('input', () => { challenge = false; render(); });
    slY.addEventListener('input', () => { challenge = false; render(); });
    slI.addEventListener('input', render);

    btnAdv.addEventListener('click', () => {
      const P = p();
      const X = Math.floor(Math.random() * P);           /* 0..p−1 */
      const Y = 1 + Math.floor(Math.random() * (P - X)); /* 1..p−|x| */
      slX.max = String(P - 1);
      slX.value = String(X);
      slY.max = String(P - X);
      slY.value = String(Y);
      slI.value = '1';
      challenge = true;
      render();
    });

    render();
  }

  TC.sections.push({ name: 's3-bombeamento', init });
})();
