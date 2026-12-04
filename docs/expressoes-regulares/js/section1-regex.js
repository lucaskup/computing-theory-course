/* Seção 1: testador de expressões regulares na sintaxe da aula.
   Motor próprio (não usa RegExp de JavaScript): tokenizador + parser
   descendente recursivo → AFN de Thompson → simulação por ε-fecho.
   Sintaxe: símbolos do alfabeto, Σ (símbolo qualquer), ε, ∅, parênteses,
   pós-fixados * e ⁺, justaposição (concatenação) e ∪ (união). */
(function () {
  'use strict';
  window.TC = window.TC || {};
  TC.sections = TC.sections || [];

  /* ───────── tokenizador ───────── */
  function tokenize(src, alphabet) {
    const toks = [];
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t') continue;
      if (ch === '(') toks.push({ t: '(', pos: i });
      else if (ch === ')') toks.push({ t: ')', pos: i });
      else if (ch === '*') toks.push({ t: 'star', pos: i });
      else if (ch === '⁺') toks.push({ t: 'plus', pos: i });
      else if (ch === '∪') toks.push({ t: 'union', pos: i });
      else if (ch === 'Σ') toks.push({ t: 'any', pos: i });
      else if (ch === 'ε') toks.push({ t: 'eps', pos: i });
      else if (ch === '∅') toks.push({ t: 'empty', pos: i });
      else if (alphabet.indexOf(ch) !== -1) toks.push({ t: 'sym', sym: ch, pos: i });
      else {
        throw new Error("símbolo inválido '" + ch + "' na posição " + (i + 1) +
          ' (use ' + alphabet.join(', ') + ', Σ, ε, ∅, ∪, *, ⁺ e parênteses)');
      }
    }
    return toks;
  }

  /* ───────── parser descendente recursivo ─────────
     uniao  := concat ('∪' concat)*
     concat := fator+
     fator  := atomo ('*' | '⁺')*
     atomo  := símbolo | Σ | ε | ∅ | '(' uniao ')'        */
  function parse(src, alphabet) {
    const toks = tokenize(src, alphabet);
    if (toks.length === 0) throw new Error('expressão vazia');
    let i = 0;
    const peek = () => (i < toks.length ? toks[i].t : null);
    const isAtomStart = (t) =>
      t === 'sym' || t === 'any' || t === 'eps' || t === 'empty' || t === '(';

    function parseUnion() {
      const parts = [parseConcat()];
      while (peek() === 'union') { i++; parts.push(parseConcat()); }
      return parts.length === 1 ? parts[0] : { op: 'union', parts };
    }
    function parseConcat() {
      const t = peek();
      if (!isAtomStart(t)) {
        if (t === 'star' || t === 'plus') {
          throw new Error('operador pós-fixado na posição ' + (toks[i].pos + 1) +
            ' sem operando antes dele');
        }
        throw new Error('esperava um símbolo, Σ, ε, ∅ ou "(" ' +
          (t === null ? 'no fim da expressão' : 'na posição ' + (toks[i].pos + 1)));
      }
      const parts = [];
      while (isAtomStart(peek())) parts.push(parseFactor());
      return parts.length === 1 ? parts[0] : { op: 'concat', parts };
    }
    function parseFactor() {
      let node = parseAtom();
      while (peek() === 'star' || peek() === 'plus') {
        node = { op: peek(), child: node };
        i++;
      }
      return node;
    }
    function parseAtom() {
      const tok = toks[i];
      if (tok.t === 'sym') { i++; return { op: 'sym', sym: tok.sym }; }
      if (tok.t === 'any') { i++; return { op: 'any' }; }
      if (tok.t === 'eps') { i++; return { op: 'eps' }; }
      if (tok.t === 'empty') { i++; return { op: 'empty' }; }
      /* só resta '(' */
      i++;
      const e = parseUnion();
      if (peek() !== ')') throw new Error('parêntese aberto na posição ' + (tok.pos + 1) + ' não foi fechado');
      i++;
      return e;
    }

    const ast = parseUnion();
    if (i < toks.length) {
      throw new Error("token inesperado na posição " + (toks[i].pos + 1));
    }
    return ast;
  }

  /* ───────── construção de Thompson ─────────
     Cada estado é { eps: [destinos], trans: [{sym, to}] };
     sym === null representa Σ (qualquer símbolo do alfabeto). */
  function compile(ast) {
    const states = [];
    function st() { states.push({ eps: [], trans: [] }); return states.length - 1; }

    function build(n) {
      if (n.op === 'sym' || n.op === 'any') {
        const s = st(), f = st();
        states[s].trans.push({ sym: n.op === 'any' ? null : n.sym, to: f });
        return { s, f };
      }
      if (n.op === 'eps') {
        const s = st(), f = st();
        states[s].eps.push(f);
        return { s, f };
      }
      if (n.op === 'empty') {
        const s = st(), f = st(); /* sem transições: nada é aceito */
        return { s, f };
      }
      if (n.op === 'union') {
        const s = st(), f = st();
        for (const p of n.parts) {
          const fr = build(p);
          states[s].eps.push(fr.s);
          states[fr.f].eps.push(f);
        }
        return { s, f };
      }
      if (n.op === 'concat') {
        const frs = n.parts.map(build);
        for (let k = 0; k + 1 < frs.length; k++) states[frs[k].f].eps.push(frs[k + 1].s);
        return { s: frs[0].s, f: frs[frs.length - 1].f };
      }
      /* star e plus: ⁺ é igual a *, mas sem o atalho ε do início ao fim */
      const s = st(), f = st();
      const fr = build(n.child);
      states[s].eps.push(fr.s);
      if (n.op === 'star') states[s].eps.push(f);
      states[fr.f].eps.push(fr.s);
      states[fr.f].eps.push(f);
      return { s, f };
    }

    const fr = build(ast);
    return { states, start: fr.s, accept: fr.f };
  }

  /* ───────── simulação por ε-fecho ───────── */
  function closure(nfa, set) {
    const seen = new Set(set);
    const stack = Array.from(set);
    while (stack.length) {
      const s = stack.pop();
      for (const t of nfa.states[s].eps) {
        if (!seen.has(t)) { seen.add(t); stack.push(t); }
      }
    }
    return seen;
  }

  function accepts(nfa, str) {
    let cur = closure(nfa, [nfa.start]);
    for (const ch of str) {
      const next = new Set();
      for (const s of cur) {
        for (const tr of nfa.states[s].trans) {
          if (tr.sym === null || tr.sym === ch) next.add(tr.to);
        }
      }
      if (next.size === 0) return false;
      cur = closure(nfa, next);
    }
    return cur.has(nfa.accept);
  }

  /* Motor exposto para as outras seções. */
  TC.regex = {
    parse, compile, closure, accepts,
    compileSrc: (src, alphabet) => compile(parse(src, alphabet)),
  };

  /* ───────── galeria do exercício da aula (Σ = {0, 1}) ───────── */
  const GALLERY = [
    { er: '0*10*', desc: '{w | w contém um único 1}',
      samples: ['1', '00100', '010', 'ε', '11', '0101'] },
    { er: 'Σ*1Σ*', desc: '{w | w contém pelo menos um 1}',
      samples: ['1', '01', '0110', 'ε', '000', '0000'] },
    { er: 'Σ*001Σ*', desc: '{w | w contém a substring 001}',
      samples: ['001', '0010', '110010', '01', '000', '111'] },
    { er: '1*(01⁺)*', desc: '{w | todo 0 em w é seguido por ao menos um 1}',
      samples: ['ε', '1', '011', '0101111', '0', '100'] },
    { er: '(ΣΣ)*', desc: '{w | w tem tamanho par}',
      samples: ['ε', '01', '0110', '1', '010'] },
    { er: '(ΣΣΣ)*', desc: '{w | o tamanho de w é múltiplo de 3}',
      samples: ['ε', '010', '110110', '01', '0000'] },
    { er: '01 ∪ 10', desc: '{01, 10}',
      samples: ['01', '10', 'ε', '0110', '11'] },
    { er: '0Σ*0 ∪ 1Σ*1 ∪ 0 ∪ 1', desc: '{w | w começa e termina com o mesmo símbolo}',
      samples: ['0', '11', '0110', '01', '10'] },
    { er: '(0 ∪ ε)1*', desc: '01* ∪ 1*',
      samples: ['ε', '0111', '111', '0', '00', '10'] },
  ];

  const ALPHABET = ['0', '1'];

  /* Sobrescritos para exibição em HTML. */
  function prettyER(er) {
    return er.replace(/\*/g, '<sup>*</sup>').replace(/⁺/g, '<sup>+</sup>');
  }

  function init() {
    const $ = (id) => document.getElementById(id);
    const sel = $('s1-er');
    const desc = $('s1-desc');
    const inTest = $('s1-test');
    const verdict = $('s1-verdict');
    const samplesUl = $('s1-samples');
    const inCustom = $('s1-custom');
    const inCustomTest = $('s1-custom-test');
    const customVerdict = $('s1-custom-verdict');
    const parseErr = $('s1-parse-error');

    /* Compila a galeria uma única vez. */
    for (let k = 0; k < GALLERY.length; k++) {
      GALLERY[k].nfa = compile(parse(GALLERY[k].er, ALPHABET));
      const opt = document.createElement('option');
      opt.value = String(k);
      opt.textContent = GALLERY[k].er;
      sel.appendChild(opt);
    }

    let customNfa = null;

    function verdictHTML(ok) {
      return ok
        ? '<span class="verdict-ok">pertence à linguagem ✓</span>'
        : '<span class="verdict-bad">não pertence à linguagem ✗</span>';
    }

    function renderGallery() {
      const item = GALLERY[+sel.value];
      desc.innerHTML = '<span class="formula">' + prettyER(item.er) + '</span> = <span class="formula">' +
        prettyER(item.desc) + '</span>';
      samplesUl.innerHTML = '';
      for (const s of item.samples) {
        const str = s === 'ε' ? '' : s;
        const ok = accepts(item.nfa, str);
        const li = document.createElement('li');
        li.innerHTML = (ok ? '<span class="mark-ok">✓</span> ' : '<span class="mark-bad">✗</span> ') + s;
        samplesUl.appendChild(li);
      }
      renderTest();
    }

    function renderTest() {
      const item = GALLERY[+sel.value];
      const error = TC.wordError(inTest, '01');
      if (error) { verdict.textContent = error; return; }
      const w = inTest.value;
      verdict.innerHTML = (w === '' ? 'w = ε: ' : '') + verdictHTML(accepts(item.nfa, w));
    }

    function renderCustom() {
      try {
        customNfa = compile(parse(inCustom.value, ALPHABET));
        parseErr.textContent = '';
      } catch (e) {
        customNfa = null;
        parseErr.textContent = 'Erro de sintaxe: ' + e.message + '.';
      }
      renderCustomTest();
    }

    function renderCustomTest() {
      if (!customNfa) { customVerdict.textContent = ''; return; }
      const error = TC.wordError(inCustomTest, '01');
      if (error) { customVerdict.textContent = error; return; }
      const w = inCustomTest.value;
      customVerdict.innerHTML = (w === '' ? 'w = ε: ' : '') + verdictHTML(accepts(customNfa, w));
    }

    sel.addEventListener('change', renderGallery);
    inTest.addEventListener('input', renderTest);
    inCustom.addEventListener('input', renderCustom);
    inCustomTest.addEventListener('input', renderCustomTest);

    /* Botões de caracteres especiais (ausentes no teclado). */
    const inserts = [
      ['s1-ins-sigma', 'Σ'], ['s1-ins-eps', 'ε'], ['s1-ins-union', '∪'],
      ['s1-ins-plus', '⁺'], ['s1-ins-star', '*'], ['s1-ins-empty', '∅'],
    ];
    for (const [id, ch] of inserts) {
      $(id).addEventListener('click', () => {
        const a = inCustom.selectionStart != null ? inCustom.selectionStart : inCustom.value.length;
        const b = inCustom.selectionEnd != null ? inCustom.selectionEnd : a;
        inCustom.value = inCustom.value.slice(0, a) + ch + inCustom.value.slice(b);
        inCustom.focus();
        inCustom.setSelectionRange(a + ch.length, a + ch.length);
        renderCustom();
      });
    }

    inTest.value = '0010';
    renderGallery();
    renderCustom();
  }

  TC.sections.push({ name: 's1-regex-galeria', init });
})();
