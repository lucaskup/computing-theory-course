/* Cola compartilhada: laço de animação e inicialização das seções.
   Deve ser o ÚLTIMO script carregado na página da demo.
   O botão de tema e o seletor de paleta ficam em toggles.js. */
(function () {
  'use strict';
  window.TC = window.TC || {};

  /* Laço rAF compartilhado: roda apenas enquanto houver tickers ativos. */
  const tickers = new Set();
  let rafId = null;
  let lastTime = 0;

  function loop(now) {
    const dt = lastTime ? (now - lastTime) / 1000 : 0;
    lastTime = now;
    for (const fn of Array.from(tickers)) fn(dt);
    if (tickers.size > 0) rafId = requestAnimationFrame(loop);
    else { rafId = null; lastTime = 0; }
  }

  TC.startTicker = function (fn) {
    tickers.add(fn);
    if (rafId === null) rafId = requestAnimationFrame(loop);
  };
  TC.stopTicker = function (fn) { tickers.delete(fn); };

  /* Inicializa as seções registradas (scripts defer rodam em ordem). */
  TC.sections = TC.sections || [];
  for (const s of TC.sections) {
    try { s.init(); } catch (e) { console.error('Falha ao iniciar seção', s.name, e); }
  }
})();
