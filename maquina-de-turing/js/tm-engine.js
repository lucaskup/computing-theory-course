/* Motor compartilhado de Máquina de Turing determinística de fita única.
   Especificação de máquina:
     { states, sigma, gamma, blank: '⊔', start, accept, reject,
       delta: { estado: { símbolo: [novoEstado, escreve, 'L' | 'R'] } } }
   Convenções da aula: a fita é infinita à direita; se a cabeça tentar mover
   para a esquerda do início, ela não se move; combinações (estado, símbolo)
   sem entrada em delta levam implicitamente ao estado de rejeição. */
(function () {
  'use strict';
  window.TC = window.TC || {};

  /* Registro das máquinas das seções, preenchido por cada section*.js.
     Útil para reuso e para verificação automatizada fora do navegador. */
  const machines = {};

  function create(machine, input) {
    return {
      tape: Array.from(input),
      head: 0,
      state: machine.start,
      halted: false,
      steps: 0,
      written: new Set(),
    };
  }

  function readAt(machine, config, i) {
    const s = config.tape[i];
    return s === undefined ? machine.blank : s;
  }

  /* Aplica um movimento; devolve a regra usada
     { from, read, to, write, move, implicit }. */
  function step(machine, config) {
    if (config.halted) return null;
    const read = readAt(machine, config, config.head);
    const row = machine.delta[config.state];
    const entry = row ? row[read] : null;
    const rule = entry
      ? { from: config.state, read, to: entry[0], write: entry[1], move: entry[2], implicit: false }
      : { from: config.state, read, to: machine.reject, write: read, move: 'R', implicit: true };
    while (config.tape.length <= config.head) config.tape.push(machine.blank);
    if (rule.write !== read) config.written.add(config.head);
    config.tape[config.head] = rule.write;
    config.head = rule.move === 'L' ? Math.max(0, config.head - 1) : config.head + 1;
    config.state = rule.to;
    config.steps += 1;
    if (config.state === machine.accept || config.state === machine.reject) {
      config.halted = true;
    }
    return rule;
  }

  function lastNonBlank(machine, config) {
    for (let i = config.tape.length - 1; i >= 0; i--) {
      if (config.tape[i] !== machine.blank) return i;
    }
    return -1;
  }

  /* Notação uqv da aula: o estado aparece imediatamente antes do símbolo sob
     a cabeça. Os ⊔ à direita são aparados, mas o símbolo sob a cabeça é
     mostrado quando a célula anterior ainda não exibe um ⊔ (mesma convenção
     dos traços dos slides e da lista 03, por exemplo 11 q_reject ⊔). */
  function configString(machine, config) {
    const lastNB = lastNonBlank(machine, config);
    let u = '';
    for (let i = 0; i < config.head; i++) u += readAt(machine, config, i);
    let v = '';
    for (let i = config.head; i <= lastNB; i++) v += readAt(machine, config, i);
    if (!v && !u.endsWith(machine.blank)) v = machine.blank;
    return (u ? u + ' ' : '') + config.state + (v ? ' ' + v : '');
  }

  /* Desenha a fita em px CSS: janela visível autocentrada na cabeça,
     células escritas levemente tingidas, x em laranja esmaecido, cabeça como
     triângulo com o rótulo do estado abaixo da célula. */
  function drawTape(canvas, machine, config, opts) {
    opts = opts || {};
    const P = TC.plot;
    const t = P.theme();
    const { ctx, w, h } = P.setup(canvas);
    P.clear(ctx, w, h);

    const cell = opts.cell || 34;
    const padX = 18;
    const nMax = Math.max(3, Math.floor((w - 2 * padX) / cell));
    const lastNB = lastNonBlank(machine, config);
    const total = Math.max(lastNB, config.head) + 2;
    const shown = Math.min(nMax, total);
    let start = 0;
    if (total > shown) {
      start = Math.min(Math.max(0, config.head - (shown >> 1)), total - shown);
    }
    const x0 = (w - shown * cell) / 2;
    const yTop = Math.max(8, (h - cell - 46) / 2);

    for (let k = 0; k < shown; k++) {
      const i = start + k;
      const x = x0 + k * cell;
      const sym = readAt(machine, config, i);
      if (config.written.has(i)) {
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = t.purple;
        ctx.fillRect(x, yTop, cell, cell);
        ctx.globalAlpha = 1;
      }
      ctx.strokeStyle = t.line;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, yTop + 0.5, cell, cell);
      let color = t.fg;
      let alpha = 1;
      if (sym === machine.blank) { color = t.comment; alpha = 0.85; }
      else if (sym === 'x') { color = t.orange; alpha = 0.7; }
      ctx.fillStyle = color;
      ctx.globalAlpha = alpha;
      ctx.font = '17px "STIX Two Math", "Cambria Math", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sym, x + cell / 2, yTop + cell / 2 + 1);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'middle';
    ctx.fillStyle = t.comment;
    ctx.font = '13px sans-serif';
    if (start > 0) {
      ctx.textAlign = 'right';
      ctx.fillText('⋯', x0 - 5, yTop + cell / 2);
    }
    ctx.textAlign = 'left';
    ctx.fillText('⋯', x0 + shown * cell + 5, yTop + cell / 2); /* fita infinita */
    ctx.textBaseline = 'alphabetic';

    /* Cabeça: triângulo apontando para a célula, estado logo abaixo. */
    const hx = x0 + (config.head - start) * cell + cell / 2;
    let hc = t.purple;
    if (config.state === machine.accept) hc = t.green;
    else if (config.state === machine.reject) hc = t.red;
    const ty = yTop + cell + 4;
    ctx.fillStyle = hc;
    ctx.beginPath();
    ctx.moveTo(hx, ty);
    ctx.lineTo(hx - 8, ty + 12);
    ctx.lineTo(hx + 8, ty + 12);
    ctx.closePath();
    ctx.fill();
    ctx.font = '13px "STIX Two Math", "Cambria Math", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(config.state, hx, ty + 28);
    ctx.textAlign = 'left';
  }

  /* Constrói a tabela HTML de δ, uma linha por par (estado, símbolo), com API
     para destacar a linha da regra recém aplicada. */
  function buildDeltaTable(machine) {
    const table = document.createElement('table');
    table.className = 'delta-table';
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    for (const txt of ['estado', 'lê', 'novo estado', 'escreve', 'move']) {
      const th = document.createElement('th');
      th.textContent = txt;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const rows = new Map();
    for (const state of Object.keys(machine.delta)) {
      for (const sym of Object.keys(machine.delta[state])) {
        const e = machine.delta[state][sym];
        const tr = document.createElement('tr');
        for (const txt of [state, sym, e[0], e[1], e[2]]) {
          const td = document.createElement('td');
          td.textContent = txt;
          tr.appendChild(td);
        }
        rows.set(state + '' + sym, tr);
        tbody.appendChild(tr);
      }
    }
    table.appendChild(tbody);

    let current = null;
    return {
      el: table,
      /* Destaca a linha de uma regra; regras implícitas (para o estado de
         rejeição) não têm linha e apenas limpam o destaque. */
      highlight(rule) {
        if (current) current.classList.remove('active');
        current = null;
        if (!rule || rule.implicit) return false;
        const tr = rows.get(rule.from + '' + rule.read) || null;
        if (tr) {
          tr.classList.add('active');
          if (tr.scrollIntoView) tr.scrollIntoView({ block: 'nearest' });
        }
        current = tr;
        return !!tr;
      },
      clear() {
        if (current) current.classList.remove('active');
        current = null;
      },
    };
  }

  TC.tm = { machines, create, step, configString, drawTape, buildDeltaTable, readAt };
})();
