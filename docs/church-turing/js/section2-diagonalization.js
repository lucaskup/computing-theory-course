/* Seção 2: diagonalização de Cantor sobre a matriz de pertinência sⱼ ∈ L(Mᵢ).
   A cadeia d é o complemento da diagonal: sᵢ ∈ d ⟺ sᵢ ∉ L(Mᵢ). */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const N = 8;
  const SUB = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
  /* Ordem canônica de Σ* com Σ = {0,1}: ε, 0, 1, 00, 01, 10, 11, 000, … */
  const STRINGS = ['ε', '0', '1', '00', '01', '10', '11', '000'];

  function init() {
    const $ = (id) => document.getElementById(id);
    const wrap = $('s2-table');
    const caption = $('s2-caption');
    const btnShuffle = $('s2-shuffle');
    const btnBuild = $('s2-build');
    const doneBox = $('s2-done');

    let grid = [];          /* grid[i][j] ∈ {0,1} */
    let dRow = null;        /* null enquanto d não foi construída */
    let timer = null;       /* animação da construção */
    let cells = [];         /* cells[i][j] → <td> */
    let dCells = [];        /* dCells[j] → <td> da linha d */
    let rowBtns = [];       /* botões M₁ … M₈ */
    let checkedRows = new Set(); /* linhas já comparadas com a d atual */

    function randomGrid() {
      grid = [];
      for (let i = 0; i < N; i++) {
        const row = [];
        for (let j = 0; j < N; j++) row.push(Math.random() < 0.5 ? 1 : 0);
        grid.push(row);
      }
    }

    function stopAnim() {
      if (timer !== null) { clearInterval(timer); timer = null; }
    }

    function clearHighlights() {
      wrap.querySelectorAll('.hl-diag, .hl-pair').forEach((c) => {
        c.classList.remove('hl-diag', 'hl-pair');
      });
    }

    function clearSoftDiag() {
      wrap.querySelectorAll('.hl-diag-soft').forEach((c) => {
        c.classList.remove('hl-diag-soft');
      });
    }

    function setCaption(text) { caption.textContent = text; }

    function invalidateD() {
      dRow = null;
      clearHighlights();
      clearSoftDiag();
      checkedRows.clear();
      doneBox.classList.add('hidden');
      dCells.forEach((td) => { td.textContent = '·'; });
      rowBtns.forEach((b) => { b.disabled = true; b.classList.remove('checked'); });
      setCaption('Clique numa célula para alternar 0/1, sorteie outra tabela, ou construa d.');
    }

    function buildTable() {
      wrap.innerHTML = '';
      cells = []; dCells = []; rowBtns = [];

      const table = document.createElement('table');
      table.className = 'diag-table';

      const thead = document.createElement('thead');
      const hr = document.createElement('tr');
      const corner = document.createElement('th');
      corner.textContent = 'sⱼ ∈ L(Mᵢ)?';
      hr.appendChild(corner);
      for (let j = 0; j < N; j++) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = 's' + SUB[j + 1];
        const s = document.createElement('span');
        s.className = 's-str';
        s.textContent = STRINGS[j];
        th.appendChild(s);
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      for (let i = 0; i < N; i++) {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.scope = 'row';
        const rb = document.createElement('button');
        rb.type = 'button';
        rb.className = 'diag-rowbtn';
        rb.textContent = 'M' + SUB[i + 1];
        rb.title = 'Comparar L(M' + SUB[i + 1] + ') com d';
        rb.disabled = true;
        rb.addEventListener('click', () => compareRow(i));
        rowBtns.push(rb);
        th.appendChild(rb);
        tr.appendChild(th);

        const rowCells = [];
        for (let j = 0; j < N; j++) {
          const td = document.createElement('td');
          const cb = document.createElement('button');
          cb.type = 'button';
          cb.className = 'diag-cell';
          cb.textContent = String(grid[i][j]);
          cb.setAttribute('aria-label',
            's' + SUB[j + 1] + ' pertence a L(M' + SUB[i + 1] + '): alternar');
          cb.addEventListener('click', () => {
            if (timer !== null) return;
            grid[i][j] = 1 - grid[i][j];
            cb.textContent = String(grid[i][j]);
            invalidateD();
          });
          td.appendChild(cb);
          tr.appendChild(td);
          rowCells.push(td);
        }
        cells.push(rowCells);
        tbody.appendChild(tr);
      }

      /* Linha extra d, preenchida durante a animação. */
      const dr = document.createElement('tr');
      dr.className = 'd-row';
      const dth = document.createElement('th');
      dth.scope = 'row';
      dth.textContent = 'd';
      dr.appendChild(dth);
      for (let j = 0; j < N; j++) {
        const td = document.createElement('td');
        td.textContent = '·';
        dr.appendChild(td);
        dCells.push(td);
      }
      tbody.appendChild(dr);

      table.appendChild(tbody);
      wrap.appendChild(table);
    }

    function compareRow(i) {
      if (!dRow) return;
      clearHighlights();
      cells[i][i].classList.add('hl-pair');
      dCells[i].classList.add('hl-pair');
      checkedRows.add(i);
      rowBtns[i].classList.add('checked');
      const si = 's' + SUB[i + 1];
      const Mi = 'M' + SUB[i + 1];
      setCaption(
        'd ≠ L(' + Mi + ') porque ' + si + ' ∈ d ⟺ ' + si + ' ∉ L(' + Mi + '): ' +
        'na posição ' + (i + 1) + ', L(' + Mi + ') tem ' + grid[i][i] +
        ' e d tem ' + dRow[i] + '. ' +
        'Linhas verificadas: ' + checkedRows.size + ' de ' + N + '.'
      );
      if (checkedRows.size === N) doneBox.classList.remove('hidden');
    }

    function buildD() {
      stopAnim();
      invalidateD();
      btnBuild.disabled = true;
      btnShuffle.disabled = true;
      setCaption('Percorrendo a diagonal e invertendo cada célula…');

      const d = [];
      let step = 0;
      timer = setInterval(() => {
        clearHighlights();
        if (step < N) {
          const i = step;
          cells[i][i].classList.add('hl-diag');
          d[i] = 1 - grid[i][i];
          dCells[i].textContent = String(d[i]);
          dCells[i].classList.add('hl-pair');
          step++;
          return;
        }
        stopAnim();
        /* Marca suave e permanente da diagonal que originou d. */
        for (let k = 0; k < N; k++) cells[k][k].classList.add('hl-diag-soft');
        dRow = d;
        btnBuild.disabled = false;
        btnShuffle.disabled = false;
        rowBtns.forEach((b) => { b.disabled = false; });
        setCaption(
          'd construída. Clique numa linha Mᵢ e veja onde d difere de L(Mᵢ). ' +
          'Linhas verificadas: 0 de ' + N + '.'
        );
      }, 450);
    }

    btnShuffle.addEventListener('click', () => {
      stopAnim();
      btnBuild.disabled = false;
      randomGrid();
      buildTable();
      invalidateD();
    });
    btnBuild.addEventListener('click', buildD);

    randomGrid();
    buildTable();
    invalidateD();
  }

  TC.sections.push({ name: 's2-diagonalization', init });
})();
