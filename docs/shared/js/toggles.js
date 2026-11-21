/* Controles de aparência compartilhados pela página inicial e pelas demos:
   botão claro/escuro (#theme-toggle) e seletor de paleta no rodapé.
   O script inline no <head> de cada página aplica data-theme e data-palette
   antes da primeira pintura; aqui ficam só os controles e a gravação da escolha.
   As chaves de localStorage ('theme' e 'palette') são as mesmas do site
   lucaskup.github.io, que divide a origem com o site do curso. */
(function () {
  'use strict';

  const ICON_MOON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const ICON_SUN = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';

  const root = document.documentElement;
  /* Este arquivo fica em shared/js/, então a raiz do site está dois níveis acima. */
  const scriptUrl = document.currentScript && document.currentScript.src;
  const store = (key, value) => { try { localStorage.setItem(key, value); } catch (e) {} };

  /* Claro/escuro: o ícone mostra o tema em uso. */
  (function initTheme() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    function sync() {
      const light = root.getAttribute('data-theme') === 'light';
      btn.innerHTML = light ? ICON_SUN : ICON_MOON;
      btn.setAttribute('aria-label', light ? 'Mudar para o tema escuro' : 'Mudar para o tema claro');
    }

    btn.addEventListener('click', function () {
      const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      store('theme', next);
      sync();
    });
    sync();
  })();

  /* Paleta (Dracula / Omarchy): par de botões de texto acrescentado ao rodapé. */
  (function initPalette() {
    const footer = document.querySelector('footer');
    if (!footer) return;
    const PALETTES = ['dracula', 'omarchy'];
    const current = () => (root.getAttribute('data-palette') === 'omarchy' ? 'omarchy' : 'dracula');

    const wrap = document.createElement('p');
    wrap.className = 'palette-switch';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Tema de cores');
    wrap.textContent = 'tema:';

    const buttons = PALETTES.map(function (name) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.addEventListener('click', function () {
        if (name === 'omarchy') root.setAttribute('data-palette', name);
        else root.removeAttribute('data-palette');
        store('palette', name);
        sync();
      });
      wrap.append(' ', b);
      return b;
    });

    /* O ícone da aba acompanha a paleta. O padrão é o favicon inline da própria
       página; a variante omarchy é um arquivo na raiz do site. */
    const favicon = document.querySelector('link[rel="icon"]');
    const defaultIcon = favicon && favicon.getAttribute('href');
    const omarchyIcon = scriptUrl ? new URL('../../favicon-omarchy.svg', scriptUrl).href : null;

    function sync() {
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === current())));
      if (favicon && omarchyIcon) {
        favicon.setAttribute('href', current() === 'omarchy' ? omarchyIcon : defaultIcon);
      }
    }

    sync();
    footer.appendChild(wrap);
  })();
})();
