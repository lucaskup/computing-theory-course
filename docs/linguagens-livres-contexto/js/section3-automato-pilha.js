/* Seção 3: autômatos de pilha. M₁ reconhece {0ⁿ1ⁿ | n ≥ 0} (determinístico na
   prática: as transições ε disparam quando são o único movimento possível) e o
   AP de {wwᴿ} é simulado por busca em largura sobre configurações
   (estado, posição na entrada, pilha); se existe ramo aceitante, ele é animado;
   se não existe, um ramo representativo que falha é reconstruído e animado.
   Arestas conferidas no TikZ da aula (03-linguagens_livres_de_contexto.tex). */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  const SUB = { q1: 'q₁', q2: 'q₂', q3: 'q₃', q4: 'q₄' };
  const HPI = Math.PI / 2;

  /* trans[i] corresponde a layout().edges[i], para destacar a aresta ativa. */
  const M1 = {
    key: 'm1',
    desc: 'M₁ = (Q, Σ, Γ, δ, q₁, F), F = {q₁, q₄}, reconhece {0ⁿ1ⁿ | n ≥ 0}',
    start: 'q1',
    accept: ['q1', 'q4'],
    nondet: false,
    presets: ['0011', '000111', '01', '10', '001'],
    rejecting: ['10', '001'],
    trans: [
      { from: 'q1', to: 'q2', read: '', pop: '', push: '$' },
      { from: 'q2', to: 'q2', read: '0', pop: '', push: '0' },
      { from: 'q2', to: 'q3', read: '1', pop: '0', push: '' },
      { from: 'q3', to: 'q3', read: '1', pop: '0', push: '' },
      { from: 'q3', to: 'q4', read: '', pop: '$', push: '' },
    ],
    layout(w, h) {
      return {
        states: [
          { id: 'q1', label: 'q_1', x: 0.18 * w, y: 0.30 * h, start: true, accept: true },
          { id: 'q2', label: 'q_2', x: 0.58 * w, y: 0.30 * h },
          { id: 'q3', label: 'q_3', x: 0.58 * w, y: 0.78 * h },
          { id: 'q4', label: 'q_4', x: 0.18 * w, y: 0.78 * h, accept: true },
        ],
        edges: [
          { from: 'q1', to: 'q2', label: 'ε, ε → $', labelSide: -1 },
          { from: 'q2', to: 'q2', label: '0, ε → 0', loopAngle: -HPI },
          { from: 'q2', to: 'q3', label: '1, 0 → ε', labelSide: -1 },
          { from: 'q3', to: 'q3', label: '1, 0 → ε', loopAngle: 0 },
          { from: 'q3', to: 'q4', label: 'ε, $ → ε', labelSide: -1 },
        ],
      };
    },
  };

  const M2 = {
    key: 'm2',
    desc: 'AP para {wwᴿ | w ∈ {0,1}*}, F = {q₄}; ε, ε → ε é o palpite do meio',
    start: 'q1',
    accept: ['q4'],
    nondet: true,
    presets: ['1001', '0110', '11', '01', '010'],
    rejecting: ['01', '010'],
    trans: [
      { from: 'q1', to: 'q2', read: '', pop: '', push: '$' },
      { from: 'q2', to: 'q2', read: '0', pop: '', push: '0' },
      { from: 'q2', to: 'q2', read: '1', pop: '', push: '1' },
      { from: 'q2', to: 'q3', read: '', pop: '', push: '', guess: true },
      { from: 'q3', to: 'q3', read: '0', pop: '0', push: '' },
      { from: 'q3', to: 'q3', read: '1', pop: '1', push: '' },
      { from: 'q3', to: 'q4', read: '', pop: '$', push: '' },
    ],
    layout(w, h) {
      const y = 0.52 * h;
      return {
        states: [
          { id: 'q1', label: 'q_1', x: 0.13 * w, y, start: true },
          { id: 'q2', label: 'q_2', x: 0.38 * w, y },
          { id: 'q3', label: 'q_3', x: 0.63 * w, y },
          { id: 'q4', label: 'q_4', x: 0.88 * w, y, accept: true },
        ],
        edges: [
          { from: 'q1', to: 'q2', label: 'ε, ε → $', labelSide: -1 },
          { from: 'q2', to: 'q2', label: '0, ε → 0', loopAngle: -HPI },
          { from: 'q2', to: 'q2', label: '1, ε → 1', loopAngle: HPI },
          { from: 'q2', to: 'q3', label: 'ε, ε → ε', labelSide: -1 },
          { from: 'q3', to: 'q3', label: '0, 0 → ε', loopAngle: -HPI },
          { from: 'q3', to: 'q3', label: '1, 1 → ε', loopAngle: HPI },
          { from: 'q3', to: 'q4', label: 'ε, $ → ε', labelSide: -1 },
        ],
      };
    },
  };

  /* ── Motor de simulação ── */
  function applicable(m, state, input, pos, stack) {
    const out = [];
    for (let i = 0; i < m.trans.length; i++) {
      const t = m.trans[i];
      if (t.from !== state) continue;
      if (t.read && (pos >= input.length || input[pos] !== t.read)) continue;
      if (t.pop && (stack.length === 0 || stack[stack.length - 1] !== t.pop)) continue;
      out.push(i);
    }
    return out;
  }

  function applyT(m, i, cfg) {
    const t = m.trans[i];
    const stack = cfg.stack.slice();
    if (t.pop) stack.pop();
    if (t.push) stack.push(t.push);
    return { state: t.to, pos: cfg.pos + (t.read ? 1 : 0), stack };
  }

  const isAccepting = (m, c, n) => c.pos === n && m.accept.indexOf(c.state) >= 0;

  /* M₁: caminho determinístico (sempre há no máximo um movimento aplicável). */
  function simulateDet(m, input) {
    let cfg = { state: m.start, pos: 0, stack: [] };
    const path = [{ cfg, via: null }];
    let accepted = false, guard = 0;
    for (;;) {
      if (isAccepting(m, cfg, input.length)) { accepted = true; break; }
      const app = applicable(m, cfg.state, input, cfg.pos, cfg.stack);
      if (app.length === 0 || ++guard > 100) break;
      cfg = applyT(m, app[0], cfg);
      path.push({ cfg, via: app[0] });
    }
    return { accepted, path, explored: path.length, dead: accepted ? 0 : 1 };
  }

  /* AP de wwᴿ: BFS sobre configurações, com reconstrução do ramo aceitante.
     Na rejeição, reconstrói um ramo representativo que falha: o beco sem saída
     que consumiu mais entrada (desempate pela profundidade na árvore da BFS). */
  function simulateBFS(m, input) {
    const key = (c) => c.state + '|' + c.pos + '|' + c.stack.join('');
    const start = { state: m.start, pos: 0, stack: [] };
    const queue = [{ cfg: start, via: null, parent: null, depth: 0 }];
    const seen = new Set([key(start)]);
    let acceptNode = null, bestDead = null, bestSeen = null, explored = 0, dead = 0;
    const deeper = (a, b) => !b || a.cfg.pos > b.cfg.pos ||
      (a.cfg.pos === b.cfg.pos && a.depth > b.depth);
    while (queue.length && explored < 5000) {
      const node = queue.shift();
      explored++;
      if (isAccepting(m, node.cfg, input.length)) { acceptNode = node; break; }
      if (deeper(node, bestSeen)) bestSeen = node;
      const app = applicable(m, node.cfg.state, input, node.cfg.pos, node.cfg.stack);
      if (app.length === 0) {
        dead++;
        if (deeper(node, bestDead)) bestDead = node;
        continue;
      }
      for (const i of app) {
        const nc = applyT(m, i, node.cfg);
        const k = key(nc);
        if (seen.has(k)) continue;
        seen.add(k);
        queue.push({ cfg: nc, via: i, parent: node, depth: node.depth + 1 });
      }
    }
    const path = [];
    const tail = acceptNode || bestDead || bestSeen;
    if (tail) {
      for (let n = tail; n; n = n.parent) path.unshift({ cfg: n.cfg, via: n.via });
    } else {
      path.push({ cfg: start, via: null });
    }
    return { accepted: !!acceptNode, path, explored, dead };
  }

  const simulate = (m, input) => (m.nondet ? simulateBFS(m, input) : simulateDet(m, input));

  function init() {
    const P = TC.plot;
    const $ = (id) => document.getElementById(id);
    const cv = $('s3-diagram');
    const elInput = $('s3-input'), elPresets = $('s3-presets');
    const elCells = $('s3-cells'), elStack = $('s3-stack'), elTrace = $('s3-trace');
    const elVerdict = $('s3-verdict'), elCap = $('s3-cap');
    const btnStep = $('s3-step'), btnRun = $('s3-run'), btnReset = $('s3-reset');
    const tabM1 = $('s3-tab-m1'), tabM2 = $('s3-tab-m2');

    let machine = M1;
    let input = '0011';
    let sim = simulate(machine, input);
    let k = 0; /* índice da configuração atual em sim.path */
    let running = false, acc = 0;

    const atEnd = () => !sim || k >= sim.path.length - 1;
    const stackStr = (c) => c.stack.slice().reverse().join('') || 'ε';
    const cfgStr = (c) => '(' + SUB[c.state] + ', ' + stackStr(c) + ')';

    function drawDiagram() {
      const { ctx, w, h } = P.setup(cv);
      P.clear(ctx, w, h);
      const spec = machine.layout(w, h);
      if (!sim) {
        TC.automata.draw(ctx, spec, {});
        return;
      }
      const via = sim.path[k].via;
      TC.automata.draw(ctx, spec, {
        active: [sim.path[k].cfg.state],
        activeEdge: via === null ? -1 : via,
      });
    }

    function renderStack() {
      elStack.innerHTML = '';
      const c = sim.path[k].cfg;
      const via = sim.path[k].via;
      const pushed = via !== null && machine.trans[via].push;
      c.stack.forEach((sym, i) => {
        const cell = document.createElement('div');
        cell.className = 'stack-cell' + (sym === '$' ? ' dollar' : '') +
          (pushed && i === c.stack.length - 1 ? ' new' : '');
        cell.textContent = sym;
        elStack.appendChild(cell);
      });
    }

    function renderCells() {
      elCells.innerHTML = '';
      const pos = sim.path[k].cfg.pos;
      if (!input) {
        const cell = document.createElement('div');
        cell.className = 'char-cell empty';
        cell.textContent = 'ε';
        elCells.appendChild(cell);
        return;
      }
      for (let i = 0; i < input.length; i++) {
        const cell = document.createElement('div');
        cell.className = 'char-cell' + (i < pos ? ' done' : (i === pos ? ' cur' : ''));
        cell.textContent = input[i];
        elCells.appendChild(cell);
      }
    }

    function verdictHTML() {
      const last = sim.path[sim.path.length - 1].cfg;
      if (sim.accepted) {
        let extra = '';
        if (!input && last.state === 'q1') extra = ' (q₁ ∈ F aceita ε)';
        else if (machine.nondet) {
          extra = ' · ramo aceitante encontrado pela BFS entre ' + sim.explored + ' configurações';
        }
        return '<span class="verdict-ok">aceita ✓</span> terminou em ' + SUB[last.state] +
          ' ∈ F com a entrada consumida' + extra;
      }
      if (machine.nondet) {
        return '<span class="verdict-bad">rejeita ✗</span> nenhuma das ' + sim.explored +
          ' configurações exploradas pela BFS aceita (' + sim.dead +
          ' ramos sem saída); exibindo um ramo que falha';
      }
      const reason = last.pos < input.length
        ? 'travou em ' + SUB[last.state] + ' sem transição aplicável, entrada não consumida'
        : 'entrada consumida, mas ' + SUB[last.state] + ' ∉ F e não há transição aplicável';
      return '<span class="verdict-bad">rejeita ✗</span> ' + reason;
    }

    function renderVerdict() {
      if (atEnd()) elVerdict.innerHTML = verdictHTML();
      else {
        elVerdict.textContent = 'passo ' + k + ' de ' + (sim.path.length - 1) +
          ' · clique "Passo"';
      }
    }

    function traceLine(step) {
      const c = step.cfg;
      let pre = 'início: ';
      let suf = '';
      if (step.via !== null) {
        const t = machine.trans[step.via];
        pre = 'lê ' + (t.read || 'ε') + ', desempilha ' + (t.pop || 'ε') +
          ', empilha ' + (t.push || 'ε') + ' ⇒ ';
        if (t.guess) suf = ' <span class="guess">← palpite do meio (não determinismo)</span>';
      }
      const rest = input.slice(c.pos) || 'ε';
      return '<div>' + pre + '<span class="cfg">' + cfgStr(c) + '</span>' +
        ' · resta: ' + rest + suf + '</div>';
    }

    function renderTrace() {
      let html = '';
      for (let i = 0; i <= k; i++) html += traceLine(sim.path[i]);
      if (atEnd()) html += '<div>' + verdictHTML() + '</div>';
      elTrace.innerHTML = html;
      elTrace.scrollTop = elTrace.scrollHeight;
    }

    function updateButtons() {
      btnStep.disabled = atEnd();
      btnRun.disabled = atEnd() && !running;
      TC.btnLabel(btnRun, running ? 'pause' : 'play', running ? 'Pausar' : 'Rodar');
    }

    function render() {
      drawDiagram();
      renderStack();
      renderCells();
      renderTrace();
      renderVerdict();
      updateButtons();
    }

    function rebuild() {
      stopRun();
      const error = TC.wordError(elInput, '01');
      if (error) {
        sim = null;
        elTrace.replaceChildren();
        elCells.replaceChildren();
        elStack.replaceChildren();
        elVerdict.textContent = error;
        drawDiagram();
        updateButtons();
        return;
      }
      sim = simulate(machine, input);
      k = 0;
      render();
    }

    function step() {
      if (!atEnd()) { k++; render(); }
      if (atEnd()) stopRun();
    }

    function stopRun() {
      running = false;
      TC.stopTicker(tick);
      updateButtons();
    }

    function tick(dt) {
      acc += dt * 1.6;
      while (acc >= 1 && !atEnd()) { acc -= 1; k++; }
      render();
      if (atEnd()) stopRun();
    }

    function renderPresets() {
      elPresets.innerHTML = '';
      for (const p of machine.presets) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-ctl';
        const rejects = machine.rejecting.indexOf(p) >= 0;
        b.textContent = p;
        b.title = rejects ? 'deve rejeitar' : 'deve aceitar';
        b.addEventListener('click', () => {
          input = p;
          elInput.value = p;
          rebuild();
        });
        elPresets.appendChild(b);
      }
    }

    function setMachine(m) {
      machine = m;
      tabM1.classList.toggle('active', m === M1);
      tabM2.classList.toggle('active', m === M2);
      elCap.textContent = m.desc;
      input = m.presets[0];
      elInput.value = input;
      renderPresets();
      rebuild();
    }

    tabM1.addEventListener('click', () => setMachine(M1));
    tabM2.addEventListener('click', () => setMachine(M2));
    btnStep.addEventListener('click', () => { stopRun(); step(); });
    btnRun.addEventListener('click', () => {
      if (running) { stopRun(); render(); return; }
      if (atEnd()) return;
      running = true;
      acc = 0.6;
      updateButtons();
      TC.startTicker(tick);
    });
    btnReset.addEventListener('click', rebuild);
    elInput.addEventListener('input', () => {
      input = elInput.value;
      rebuild();
    });

    setMachine(M1);
    P.onRedraw(drawDiagram);
    P.observeResize(cv, drawDiagram);
  }

  TC.sections.push({ name: 's3-automato-pilha', init });
})();
