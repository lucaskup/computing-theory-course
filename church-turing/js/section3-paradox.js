/* Seção 3: prova por contradição de que A_MT não é Turing-decidível.
   Personagens: H (decisor hipotético), D (inverte H) e a entrada ⟨D⟩. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* Passos do argumento, com o mesmo texto da aula. */
  const STEPS = [
    'Suponha que H é um decisor para A_MT: H(⟨M, w⟩) aceita caso M aceite w e ' +
    'rejeita caso M não aceite w. Como H é um decisor, ele sempre para, mesmo se ' +
    'M entrar em loop sobre w.',
    'De posse de H, construímos uma MT D que faz o oposto. Dada uma descrição ⟨M⟩ ' +
    'de uma MT M, D chama H(⟨M, ⟨M⟩⟩): se a resposta de H for aceite, então D ' +
    'rejeita; se a resposta de H for rejeite, então D aceita.',
    'O que acontece se rodarmos D passando como entrada a descrição da própria D? ' +
    'Considere D(⟨D⟩) e analise as duas hipóteses abaixo: cada uma delas leva a ' +
    'uma contradição.',
  ];

  /* Cadeias de consequência de cada hipótese, fiéis à análise de casos da aula:
     se D aceita ⟨D⟩, então pela definição de D, H disse que D não aceita ⟨D⟩;
     se D rejeita ⟨D⟩, então pela definição de D, H disse que D aceita ⟨D⟩. */
  const CHAINS = {
    acc: [
      { chip: 'D aceita ⟨D⟩' },
      { why: 'definição de D', chip: 'H rejeitou ⟨D, ⟨D⟩⟩' },
      { why: 'definição de H', chip: 'D não aceita ⟨D⟩' },
      { why: '', chip: 'CONTRADIÇÃO', bad: true },
    ],
    rej: [
      { chip: 'D rejeita ⟨D⟩' },
      { why: 'definição de D', chip: 'H aceitou ⟨D, ⟨D⟩⟩' },
      { why: 'definição de H', chip: 'D aceita ⟨D⟩' },
      { why: '', chip: 'CONTRADIÇÃO', bad: true },
    ],
  };

  function init() {
    const $ = (id) => document.getElementById(id);
    const btnNext = $('s3-next');
    const btnReset = $('s3-reset');
    const status = $('s3-status');
    const stepsBox = $('s3-steps');
    const hypBox = $('s3-hyp');
    const conclusion = $('s3-conclusion');
    const boxes = { input: $('s3-input'), arrow: $('s3-arrow'), d: $('s3-box-d'), h: $('s3-box-h') };
    const branches = { acc: $('s3-branch-acc'), rej: $('s3-branch-rej') };
    const chains = { acc: $('s3-chain-acc'), rej: $('s3-chain-rej') };
    const hypBtns = { acc: $('s3-acc'), rej: $('s3-rej') };

    let step = 0;
    let explored = { acc: false, rej: false };
    let timers = { acc: [], rej: [] };

    function reveal(node, on) {
      node.classList.toggle('ghost', !on);
      node.classList.toggle('revealed', on);
    }

    function clearTimers(key) {
      timers[key].forEach(clearTimeout);
      timers[key] = [];
    }

    function addStep(n) {
      const div = document.createElement('div');
      div.className = 'proof-step';
      const strong = document.createElement('strong');
      strong.textContent = 'Passo ' + (n + 1) + '. ';
      div.appendChild(strong);
      div.appendChild(document.createTextNode(STEPS[n]));
      stepsBox.appendChild(div);
    }

    function updateStatus() {
      if (step < STEPS.length) {
        status.textContent = 'passo ' + step + ' de ' + STEPS.length;
        return;
      }
      const done = (explored.acc ? 1 : 0) + (explored.rej ? 1 : 0);
      if (done < 2) status.textContent = 'explore as duas hipóteses (' + done + ' de 2)';
      else status.textContent = 'as duas hipóteses levam a contradição';
    }

    function renderChain(key) {
      clearTimers(key);
      const box = chains[key];
      box.innerHTML = '';
      branches[key].classList.remove('hidden');
      CHAINS[key].forEach((item, idx) => {
        const t = setTimeout(() => {
          if (idx > 0) {
            const arrow = document.createElement('span');
            arrow.className = 'chain-arrow';
            const why = document.createElement('span');
            why.className = 'why';
            why.textContent = item.why ? '(' + item.why + ')' : ' ';
            const arr = document.createElement('span');
            arr.className = 'arr';
            arr.textContent = '⟹';
            arrow.append(why, arr);
            box.appendChild(arrow);
          }
          const chip = document.createElement('span');
          chip.className = 'chain-chip' + (item.bad ? ' contradiction' : '');
          chip.textContent = item.chip;
          box.appendChild(chip);
          if (idx === CHAINS[key].length - 1) {
            explored[key] = true;
            hypBtns[key].classList.add('explored');
            if (explored.acc && explored.rej) conclusion.classList.remove('hidden');
            updateStatus();
          }
        }, 350 * idx);
        timers[key].push(t);
      });
    }

    function next() {
      if (step >= STEPS.length) return;
      addStep(step);
      if (step === 0) reveal(boxes.h, true);
      if (step === 1) reveal(boxes.d, true);
      if (step === 2) {
        reveal(boxes.input, true);
        reveal(boxes.arrow, true);
        hypBox.classList.remove('hidden');
        btnNext.disabled = true;
      }
      step++;
      updateStatus();
    }

    function reset() {
      clearTimers('acc');
      clearTimers('rej');
      step = 0;
      explored = { acc: false, rej: false };
      stepsBox.innerHTML = '';
      chains.acc.innerHTML = '';
      chains.rej.innerHTML = '';
      branches.acc.classList.add('hidden');
      branches.rej.classList.add('hidden');
      hypBox.classList.add('hidden');
      conclusion.classList.add('hidden');
      hypBtns.acc.classList.remove('explored');
      hypBtns.rej.classList.remove('explored');
      btnNext.disabled = false;
      Object.values(boxes).forEach((b) => reveal(b, false));
      updateStatus();
    }

    btnNext.addEventListener('click', next);
    btnReset.addEventListener('click', reset);
    hypBtns.acc.addEventListener('click', () => renderChain('acc'));
    hypBtns.rej.addEventListener('click', () => renderChain('rej'));

    reset();
  }

  TC.sections.push({ name: 's3-paradox', init });
})();
