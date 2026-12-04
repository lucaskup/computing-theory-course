/* Seção 1: prova de que HALT_MT é indecidível.
   S decide A_MT usando o decisor hipotético R de HALT_MT como subrotina;
   o aluno escolhe o comportamento de M sobre w e vê o caminho de S. */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* Cada cenário é uma cadeia de consequências, fiel à construção da aula:
     R responde primeiro se M para sobre w; a simulação só roda em caso de
     parada garantida. */
  const SCENARIOS = {
    aceita: {
      verdict: { text: 'S aceita', cls: 'v-accept' },
      chain: [
        { chip: '⟨M, w⟩ chega a S', box: 'input' },
        { why: 'passo 1', chip: 'S executa R sobre ⟨M, w⟩', box: 'r' },
        { why: 'M aceita w, logo M para', chip: 'R aceita', box: 'r' },
        { why: 'parada garantida', chip: 'S simula M sobre w até o fim', box: 'sim' },
        { why: 'a simulação aceita', chip: 'S aceita', ok: true, box: 'out' },
      ],
      note: 'A simulação do passo final termina, pois R garantiu que M para sobre w.',
    },
    rejeita: {
      verdict: { text: 'S rejeita', cls: 'v-reject' },
      chain: [
        { chip: '⟨M, w⟩ chega a S', box: 'input' },
        { why: 'passo 1', chip: 'S executa R sobre ⟨M, w⟩', box: 'r' },
        { why: 'M rejeita w, e rejeitar é parar', chip: 'R aceita', box: 'r' },
        { why: 'parada garantida', chip: 'S simula M sobre w até o fim', box: 'sim' },
        { why: 'a simulação rejeita', chip: 'S rejeita', bad: true, box: 'out' },
      ],
      note: 'Mesmo quando M rejeita, a computação de M para: R aceita e a simulação termina.',
    },
    loop: {
      verdict: { text: 'S rejeita', cls: 'v-reject' },
      chain: [
        { chip: '⟨M, w⟩ chega a S', box: 'input' },
        { why: 'passo 1', chip: 'S executa R sobre ⟨M, w⟩', box: 'r' },
        { why: 'M nunca para sobre w', chip: 'R rejeita', box: 'r' },
        { why: 'M não para, logo não aceita w', chip: 'S rejeita sem simular M', bad: true, box: 'out' },
      ],
      note: 'O caso decisivo: S desvia da simulação e não fica presa no loop de M.',
    },
  };

  function init() {
    const $ = (id) => document.getElementById(id);
    const buttons = {
      aceita: $('s1-sc-aceita'),
      rejeita: $('s1-sc-rejeita'),
      loop: $('s1-sc-loop'),
    };
    const btnReset = $('s1-reset');
    const status = $('s1-status');
    const chainBox = $('s1-chain');
    const note = $('s1-note');
    const conclusion = $('s1-conclusion');
    const verdict = $('s1-verdict');
    const rFlag = $('s1-r-flag');
    const boxes = {
      input: $('s1-input'),
      r: $('s1-box-r'),
      sim: $('s1-box-sim'),
      out: verdict,
    };

    let explored = { aceita: false, rejeita: false, loop: false };
    let timers = [];

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers = [];
    }

    function clearHighlights() {
      Object.values(boxes).forEach((b) => b.classList.remove('diagram-on'));
    }

    function resetVerdict() {
      verdict.textContent = '?';
      verdict.classList.remove('v-accept', 'v-reject');
    }

    function updateStatus() {
      const done = Object.values(explored).filter(Boolean).length;
      if (done < 3) status.textContent = 'explore os três cenários (' + done + ' de 3)';
      else status.innerHTML = 'S para nos três cenários: S decide A<sub>MT</sub>';
    }

    function play(key) {
      clearTimers();
      clearHighlights();
      resetVerdict();
      chainBox.innerHTML = '';
      note.textContent = '';
      const sc = SCENARIOS[key];
      sc.chain.forEach((item, idx) => {
        const t = setTimeout(() => {
          clearHighlights();
          if (item.box) boxes[item.box].classList.add('diagram-on');
          if (idx > 0) {
            const arrow = document.createElement('span');
            arrow.className = 'chain-arrow';
            const why = document.createElement('span');
            why.className = 'why';
            why.textContent = item.why ? '(' + item.why + ')' : ' ';
            const arr = document.createElement('span');
            arr.className = 'arr';
            arr.textContent = '⟹';
            arrow.append(why, arr);
            chainBox.appendChild(arrow);
          }
          const chip = document.createElement('span');
          chip.className = 'chain-chip' + (item.ok ? ' ok' : '') + (item.bad ? ' bad' : '');
          chip.textContent = item.chip;
          chainBox.appendChild(chip);
          if (idx === sc.chain.length - 1) {
            verdict.textContent = sc.verdict.text;
            verdict.classList.add(sc.verdict.cls);
            note.textContent = sc.note;
            explored[key] = true;
            buttons[key].classList.add('explored');
            if (explored.aceita && explored.rejeita && explored.loop) {
              conclusion.classList.remove('hidden');
              boxes.r.classList.add('refuted');
              rFlag.classList.remove('hidden');
            }
            updateStatus();
          }
        }, 420 * idx);
        timers.push(t);
      });
    }

    function reset() {
      clearTimers();
      clearHighlights();
      resetVerdict();
      chainBox.innerHTML = '';
      note.textContent = '';
      explored = { aceita: false, rejeita: false, loop: false };
      Object.values(buttons).forEach((b) => b.classList.remove('explored'));
      conclusion.classList.add('hidden');
      boxes.r.classList.remove('refuted');
      rFlag.classList.add('hidden');
      updateStatus();
    }

    Object.keys(buttons).forEach((key) => {
      buttons[key].addEventListener('click', () => play(key));
    });
    btnReset.addEventListener('click', reset);

    reset();
  }

  TC.sections.push({ name: 's1-reducao-halt', init });
})();
