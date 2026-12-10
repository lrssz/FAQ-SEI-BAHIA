(function () {
  const THEME_KEY = 'seibahia-theme';

  function aplicarTema(tema) {
    document.documentElement.setAttribute('data-theme', tema);
    atualizarIconeTema(tema);
  }

  function atualizarIconeTema(tema) {
    const themeIcon = document.getElementById('themeIcon');
    const themeToggle = document.getElementById('themeToggle');
    if (!themeIcon || !themeToggle) return;

    if (tema === 'dark') {
      // Ícone do Sol (para voltar ao claro)
      themeIcon.innerHTML = `
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      `;
      themeToggle.setAttribute('aria-label', 'Mudar para tema claro');
      themeToggle.setAttribute('title', 'Mudar para tema claro');
    } else {
      // Ícone da Lua (para ir ao escuro)
      themeIcon.innerHTML = `
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      `;
      themeToggle.setAttribute('aria-label', 'Mudar para tema escuro');
      themeToggle.setAttribute('title', 'Mudar para tema escuro');
    }
  }

  function obterTemaAtual() {
    const salvo = localStorage.getItem(THEME_KEY);
    if (salvo) return salvo;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  let menuUpdateSeq = 0;

  async function atualizarMenuModeracao() {
    const mySeq = ++menuUpdateSeq;
    const nav = document.querySelector('header nav');
    const api = window.SeiAPI || window.SEIForumAPI;
    if (!nav || !api || typeof api.usuarioAtual !== 'function') return;

    try {
      const usuario = await api.usuarioAtual();
      if (mySeq !== menuUpdateSeq) return;

      const existentes = nav.querySelectorAll('a[data-nav-moderacao="true"]');
      if (!usuario || usuario.papel !== 'moderador') {
        existentes.forEach(el => el.remove());
        return;
      }

      const pendentes = await api.listarDenuncias({ status: 'pendente' });
      if (mySeq !== menuUpdateSeq) return;

      const count = Array.isArray(pendentes) ? pendentes.length : 0;
      let link = nav.querySelector('a[data-nav-moderacao="true"]');

      // Remove eventuais duplicatas de segurança
      const todosLinks = nav.querySelectorAll('a[data-nav-moderacao="true"]');
      for (let i = 1; i < todosLinks.length; i++) {
        todosLinks[i].remove();
      }

      if (!link) {
        link = document.createElement('a');
        link.href = 'moderacao.html';
        link.dataset.navModeracao = 'true';
        link.className = 'nav-mod-link';

        const path = window.location.pathname || '';
        if (path.endsWith('/moderacao.html') || path.endsWith('moderacao.html')) {
          link.setAttribute('aria-current', 'page');
        }

        const labelSpan = document.createElement('span');
        labelSpan.textContent = 'MODERAÇÃO';

        const badgeSpan = document.createElement('span');
        badgeSpan.className = 'nav-mod-badge';
        badgeSpan.textContent = String(count);

        link.appendChild(labelSpan);
        link.appendChild(badgeSpan);
        nav.appendChild(link);
      } else {
        const badgeSpan = link.querySelector('.nav-mod-badge');
        if (badgeSpan) {
          badgeSpan.textContent = String(count);
        }
      }

      link.setAttribute(
        'aria-label',
        count === 1 ? 'Moderação (1 denúncia pendente)' : `Moderação (${count} denúncias pendentes)`
      );
    } catch (e) {
      const existentes = nav.querySelectorAll('a[data-nav-moderacao="true"]');
      existentes.forEach(el => el.remove());
    }
  }

  window.atualizarMenuModeracao = atualizarMenuModeracao;

  // Inicialização
  const temaInicial = obterTemaAtual();
  aplicarTema(temaInicial);

  // Listener para o botão de alternância e atualização do menu de moderação
  document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('themeToggle');
    atualizarIconeTema(obterTemaAtual());
    atualizarMenuModeracao();

    if (themeToggle) {
      themeToggle.addEventListener('click', () => {
        const atual = document.documentElement.getAttribute('data-theme') || obterTemaAtual();
        const novoTema = atual === 'dark' ? 'light' : 'dark';
        localStorage.setItem(THEME_KEY, novoTema);
        aplicarTema(novoTema);
      });
    }
  });

  // Reagir a mudanças nas preferências do sistema operacional
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem(THEME_KEY)) {
      aplicarTema(e.matches ? 'dark' : 'light');
    }
  });
})();
