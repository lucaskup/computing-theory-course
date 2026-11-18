/* Seção 3: prova por contradição de que A_MT não é Turing-decidível.
   Personagens: H (decisor hipotético), D (inverte H) e a entrada ⟨D⟩. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* Passos do argumento, com o mesmo texto da aula. São HTML fixo deste
     arquivo (permitem <sub>), inseridos com innerHTML em addStep. */
  const STEPS = [
    'Suponha que H é um decisor para A<sub>MT</sub>: H(⟨M, w⟩) aceita caso M aceite w e ' +
    'rejeita caso M não aceite w. Como H é um decisor, ele sempre para, mesmo se ' +
    'M entrar em loop sobre w.',
    'De posse de H, construímos uma MT D que faz o oposto. Dada uma descrição ⟨M⟩ ' +
    'de uma MT M, D chama H(⟨M, ⟨M⟩⟩): se a resposta de H for aceite, então D ' +
    'rejeita; se a resposta de H for rejeite, então D aceita.',
    'O que acontece se rodarmos D passando como entrada a descrição da própria D? ' +
    'Em D(⟨D⟩), a máquina D chama H(⟨D, ⟨D⟩⟩). Como H é um decisor, ele sempre para ' +
    'e só tem duas respostas possíveis: aceitar ou rejeitar. Explore as duas abaixo: ' +
    'cada uma leva a uma contradição.',
  ];

  /* Trace de execução de D(⟨D⟩) para cada resposta possível de H, o caso
     exaustivo: os dois traces compartilham os passos 1 e 2 e divergem na
     resposta de H, e cada um termina com D desmentindo o que H afirmou. */
  const TRACES = {
    acc: [
      { text: 'D recebe a própria descrição como entrada: D(⟨D⟩).' },
      { text: 'D chama H, passando a máquina D e a entrada ⟨D⟩: H(⟨D, ⟨D⟩⟩).' },
      { text: 'H analisa ⟨D, ⟨D⟩⟩ e responde: aceita. Ou seja, H afirma que D aceita ⟨D⟩.' },
      { text: 'D inverte a saída de H: como H aceitou, D rejeita ⟨D⟩.' },
      { text: 'Contradição: H afirmou que D aceita ⟨D⟩, mas a execução terminou com D rejeitando ⟨D⟩. O decisor H respondeu errado.', bad: true },
    ],
    rej: [
      { text: 'D recebe a própria descrição como entrada: D(⟨D⟩).' },
      { text: 'D chama H, passando a máquina D e a entrada ⟨D⟩: H(⟨D, ⟨D⟩⟩).' },
      { text: 'H analisa ⟨D, ⟨D⟩⟩ e responde: rejeita. Ou seja, H afirma que D não aceita ⟨D⟩.' },
      { text: 'D inverte a saída de H: como H rejeitou, D aceita ⟨D⟩.' },
      { text: 'Contradição: H afirmou que D não aceita ⟨D⟩, mas a execução terminou com D aceitando ⟨D⟩. O decisor H respondeu errado.', bad: true },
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
    const hFlag = $('s3-h-flag');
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
      const body = document.createElement('span');
      body.innerHTML = STEPS[n];
      div.appendChild(body);
      stepsBox.appendChild(div);
    }

    function updateStatus() {
      if (step < STEPS.length) {
        status.textContent = 'passo ' + step + ' de ' + STEPS.length;
        return;
      }
      const done = (explored.acc ? 1 : 0) + (explored.rej ? 1 : 0);
      if (done < 2) status.textContent = 'explore as duas respostas possíveis de H (' + done + ' de 2)';
      else status.textContent = 'as duas respostas de H contradizem: a suposição é falsa';
    }

    function renderChain(key) {
      clearTimers(key);
      const box = chains[key];
      box.innerHTML = '';
      branches[key].classList.remove('hidden');
      TRACES[key].forEach((item, idx) => {
        const t = setTimeout(() => {
          const line = document.createElement('div');
          line.className = 'trace-step' + (item.bad ? ' contradiction' : '');
          const num = document.createElement('span');
          num.className = 't-num';
          num.textContent = item.bad ? '✗' : (idx + 1) + '.';
          line.appendChild(num);
          line.appendChild(document.createTextNode(item.text));
          box.appendChild(line);
          if (idx === TRACES[key].length - 1) {
            explored[key] = true;
            hypBtns[key].classList.add('explored');
            if (explored.acc && explored.rej) {
              conclusion.classList.remove('hidden');
              boxes.h.classList.add('refuted');
              hFlag.classList.remove('hidden');
            }
            updateStatus();
          }
        }, 550 * idx);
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
      boxes.h.classList.remove('refuted');
      hFlag.classList.add('hidden');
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
