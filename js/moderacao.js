/**
 * Painel de Moderação do Fórum SEI Bahia (js/moderacao.js)
 * Etapa 3B - Protótipo de Demonstração
 *
 * REGRAS:
 * - Acesso a dados exclusivamente via window.SeiAPI (js/api.js).
 * - Todo texto de usuário inserido exclusivamente via textContent (prevenção contra XSS).
 * - Caminhos relativos sem barra inicial.
 */

document.addEventListener('DOMContentLoaded', async () => {
  'use strict';

  const api = window.SeiAPI;
  if (!api) {
    console.error('Módulo SeiAPI não encontrado. Certifique-se de que js/api.js foi carregado.');
    return;
  }

  // Elementos principais
  const feedbackRegion = document.getElementById('feedbackRegion');
  const modStatusBanner = document.getElementById('modStatusBanner');
  const profileSelector = document.getElementById('profileSelector');
  const activeProfileBadge = document.getElementById('activeProfileBadge');
  const btnResetDados = document.getElementById('btnResetDados');

  const modAcessoRestrito = document.getElementById('modAcessoRestrito');
  const modPainelConteudo = document.getElementById('modPainelConteudo');

  // Abas
  const tabButtons = Array.from(document.querySelectorAll('.mod-tab-btn[role="tab"]'));
  const tabPanels = Array.from(document.querySelectorAll('.mod-tabpanel[role="tabpanel"]'));
  const countTabDenuncias = document.getElementById('countTabDenuncias');
  const countTabOcultos = document.getElementById('countTabOcultos');
  const countTabFixadas = document.getElementById('countTabFixadas');

  // Conteúdos das abas
  const denunciasFiltros = document.getElementById('denunciasFiltros');
  const listaDenuncias = document.getElementById('listaDenuncias');
  const listaOcultos = document.getElementById('listaOcultos');
  const listaFixadas = document.getElementById('listaFixadas');
  const buscaFixarPergunta = document.getElementById('buscaFixarPergunta');
  const clearBuscaFixar = document.getElementById('clearBuscaFixar');
  const listaParaFixar = document.getElementById('listaParaFixar');
  const registroTableWrap = document.getElementById('registroTableWrap');
  const tbodyRegistro = document.getElementById('tbodyRegistro');
  const registroEmptyState = document.getElementById('registroEmptyState');

  // Estado local
  let usuario = await api.usuarioAtual();
  let filtroDenunciaAtivo = 'pendente';
  let abaAtivaId = 'tab-denuncias';
  let termoBuscaFixar = '';

  const MOTIVOS_LABELS = {
    ofensivo: 'Conteúdo ofensivo ou desrespeitoso',
    dados_sigilosos: 'Dados pessoais ou sigilosos',
    spam: 'Spam ou propaganda indevida',
    fora_do_tema: 'Fora do tema do SEI Bahia',
    outro: 'Outro motivo'
  };

  const ACOES_LABELS = {
    ocultar: 'Ocultou',
    mostrar: 'Restaurou',
    fixar: 'Fixou',
    desafixar: 'Desafixou',
    acatar: 'Acatou denúncia',
    arquivar: 'Arquivou denúncia'
  };

  /* ==========================================================================
     UTILITÁRIOS E FEEDBACK ACESSÍVEL
     ========================================================================== */

  function normalizar(texto) {
    if (!texto) return '';
    return texto
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function anunciar(mensagem) {
    if (feedbackRegion) {
      feedbackRegion.textContent = '';
      setTimeout(() => {
        feedbackRegion.textContent = mensagem;
      }, 40);
    }
  }

  function mostrarMensagem(tipo, mensagem) {
    anunciar(mensagem);
    if (!modStatusBanner) return;

    modStatusBanner.textContent = '';
    modStatusBanner.className = `mod-status-banner is-${tipo}`;
    modStatusBanner.setAttribute('role', tipo === 'error' ? 'alert' : 'status');

    const iconSpan = document.createElement('span');
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.textContent = tipo === 'error' ? '⚠️' : '✓';

    const msgSpan = document.createElement('span');
    msgSpan.className = 'mod-status-msg';
    msgSpan.textContent = mensagem;

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className = 'mod-status-close';
    btnClose.setAttribute('aria-label', 'Fechar aviso');
    btnClose.textContent = '×';
    btnClose.addEventListener('click', () => {
      modStatusBanner.hidden = true;
    });

    modStatusBanner.appendChild(iconSpan);
    modStatusBanner.appendChild(msgSpan);
    modStatusBanner.appendChild(btnClose);
    modStatusBanner.hidden = false;
  }

  function limparMensagem() {
    if (modStatusBanner) {
      modStatusBanner.hidden = true;
      modStatusBanner.textContent = '';
    }
  }

  function formatarDataRelativa(dataIso) {
    if (!dataIso) return '';
    const agora = Date.now();
    const data = new Date(dataIso).getTime();
    const seg = Math.max(0, Math.floor((agora - data) / 1000));

    if (seg < 60) return 'Agora mesmo';
    const min = Math.floor(seg / 60);
    if (min < 60) return min === 1 ? 'Há 1 minuto' : `Há ${min} minutos`;
    const horas = Math.floor(min / 60);
    if (horas < 24) return horas === 1 ? 'Há 1 hora' : `Há ${horas} horas`;
    const dias = Math.floor(horas / 24);
    if (dias < 7) return dias === 1 ? 'Há 1 dia' : `Há ${dias} dias`;
    const semanas = Math.floor(dias / 7);
    if (semanas < 5) return semanas === 1 ? 'Há 1 semana' : `Há ${semanas} semanas`;
    const meses = Math.floor(dias / 30);
    if (meses < 12) return meses === 1 ? 'Há 1 mês' : `Há ${meses} meses`;
    const anos = Math.floor(dias / 365);
    return anos === 1 ? 'Há 1 ano' : `Há ${anos} anos`;
  }

  function formatarDataCompleta(dataIso) {
    if (!dataIso) return '';
    try {
      const d = new Date(dataIso);
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dataIso;
    }
  }

  function criarEstadoVazio(icone, titulo, descricao) {
    const box = document.createElement('div');
    box.className = 'empty-state';

    const iconEl = document.createElement('div');
    iconEl.className = 'empty-state-icon';
    iconEl.setAttribute('aria-hidden', 'true');
    iconEl.textContent = icone;

    const h3 = document.createElement('h3');
    h3.textContent = titulo;

    const p = document.createElement('p');
    p.textContent = descricao;

    box.appendChild(iconEl);
    box.appendChild(h3);
    box.appendChild(p);
    return box;
  }

  function montarUrlItem(tipo, itemId, itemResumo) {
    if (!itemResumo || !itemResumo.perguntaId) return '';
    const base = `pergunta.html?id=${encodeURIComponent(itemResumo.perguntaId)}`;
    return tipo === 'resposta' && itemId ? `${base}#resposta-${encodeURIComponent(itemId)}` : base;
  }

  /* ==========================================================================
     GERENCIAMENTO DE PERFIL E ACESSO RESTRITO
     ========================================================================== */

  function renderizarPerfilAtivo() {
    if (profileSelector) {
      profileSelector.value = usuario.id || usuario.papel;
    }

    if (activeProfileBadge) {
      activeProfileBadge.textContent = '';

      const badgeIcon = document.createElement('span');
      badgeIcon.className = 'profile-badge-icon';
      badgeIcon.setAttribute('aria-hidden', 'true');

      if (usuario.papel === 'moderador') {
        badgeIcon.textContent = '🛡️';
      } else if (usuario.papel === 'usuario') {
        badgeIcon.textContent = '👤';
      } else {
        badgeIcon.textContent = '🌐';
      }

      const infoContainer = document.createElement('span');
      infoContainer.className = 'profile-badge-text';

      const nomeEl = document.createElement('strong');
      nomeEl.textContent = usuario.nome;

      const orgaoEl = document.createElement('span');
      orgaoEl.className = 'profile-badge-sub';
      orgaoEl.textContent = ` (${usuario.orgao})`;

      infoContainer.appendChild(nomeEl);
      infoContainer.appendChild(orgaoEl);

      activeProfileBadge.appendChild(badgeIcon);
      activeProfileBadge.appendChild(infoContainer);
    }
  }

  function limparDadosRenderizados() {
    if (denunciasFiltros) denunciasFiltros.textContent = '';
    if (listaDenuncias) listaDenuncias.textContent = '';
    if (listaOcultos) listaOcultos.textContent = '';
    if (listaFixadas) listaFixadas.textContent = '';
    if (listaParaFixar) listaParaFixar.textContent = '';
    if (tbodyRegistro) tbodyRegistro.textContent = '';
    if (countTabDenuncias) countTabDenuncias.textContent = '0';
    if (countTabOcultos) countTabOcultos.textContent = '0';
    if (countTabFixadas) countTabFixadas.textContent = '0';
  }

  async function renderizarPainel() {
    // Verificação na renderização: Visitante e Usuário não carregam dados do painel
    if (!usuario || usuario.papel !== 'moderador') {
      limparDadosRenderizados();
      if (modPainelConteudo) modPainelConteudo.hidden = true;
      if (modAcessoRestrito) modAcessoRestrito.hidden = false;
      return;
    }

    if (modAcessoRestrito) modAcessoRestrito.hidden = true;
    if (modPainelConteudo) modPainelConteudo.hidden = false;

    try {
      await Promise.all([
        carregarAbaDenuncias(),
        carregarAbaOcultos(),
        carregarAbaFixadas(),
        carregarAbaRegistro()
      ]);
    } catch (err) {
      mostrarMensagem('error', err.message || 'Erro ao carregar dados do painel de moderação.');
    }
  }

  async function trocarPerfil(novoPerfilId) {
    try {
      limparMensagem();
      usuario = await api.entrar(novoPerfilId);
      renderizarPerfilAtivo();
      await renderizarPainel();
      if (window.atualizarMenuModeracao) {
        await window.atualizarMenuModeracao();
      }
      anunciar(`Perfil alternado para ${usuario.nome} (${usuario.papel}).`);
    } catch (err) {
      mostrarMensagem('error', err.message || 'Erro ao alternar perfil.');
    }
  }

  if (profileSelector) {
    profileSelector.addEventListener('change', async (e) => {
      await trocarPerfil(e.target.value);
    });
  }

  if (btnResetDados) {
    btnResetDados.addEventListener('click', async () => {
      const confirmacao = window.confirm(
        'Deseja restaurar as perguntas, respostas e denúncias originais de exemplo?\n\nTodas as alterações salvas neste navegador serão reiniciadas.'
      );
      if (!confirmacao) return;

      try {
        await api.resetarDados();
        termoBuscaFixar = '';
        if (buscaFixarPergunta) buscaFixarPergunta.value = '';
        await renderizarPainel();
        if (window.atualizarMenuModeracao) {
          await window.atualizarMenuModeracao();
        }
        mostrarMensagem('success', 'Dados originais de demonstração restaurados com sucesso.');
      } catch (err) {
        mostrarMensagem('error', err.message || 'Erro ao restaurar dados de exemplo.');
      }
    });
  }

  /* ==========================================================================
     NAVEGAÇÃO POR ABAS ACESSÍVEL (tablist)
     ========================================================================== */

  function ativarAba(tabId, moverFoco = false) {
    abaAtivaId = tabId;
    tabButtons.forEach(btn => {
      const selecionada = btn.id === tabId;
      btn.setAttribute('aria-selected', selecionada ? 'true' : 'false');
      btn.tabIndex = selecionada ? 0 : -1;
      if (selecionada && moverFoco) {
        btn.focus();
      }
    });

    tabPanels.forEach(panel => {
      const controlsId = panel.getAttribute('aria-labelledby');
      panel.hidden = controlsId !== tabId;
    });
  }

  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      ativarAba(btn.id, false);
    });

    btn.addEventListener('keydown', (e) => {
      let novoIndex = null;
      if (e.key === 'ArrowRight') {
        novoIndex = (index + 1) % tabButtons.length;
      } else if (e.key === 'ArrowLeft') {
        novoIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      } else if (e.key === 'Home') {
        novoIndex = 0;
      } else if (e.key === 'End') {
        novoIndex = tabButtons.length - 1;
      }

      if (novoIndex !== null) {
        e.preventDefault();
        ativarAba(tabButtons[novoIndex].id, true);
      }
    });
  });

  /* ==========================================================================
     ABA 1: DENÚNCIAS
     ========================================================================== */

  async function carregarAbaDenuncias() {
    if (!listaDenuncias || !denunciasFiltros) return;

    const todasDenuncias = await api.listarDenuncias({ status: 'todos' });

    const totalPendentes = todasDenuncias.filter(d => d.status === 'pendente').length;
    const totalArquivadas = todasDenuncias.filter(d => d.status === 'arquivada').length;
    const totalAcatadas = todasDenuncias.filter(d => d.status === 'acatada').length;

    if (countTabDenuncias) {
      countTabDenuncias.textContent = String(totalPendentes);
    }

    // Chips de filtro
    denunciasFiltros.textContent = '';
    const opcoes = [
      { id: 'pendente', label: 'Pendentes', total: totalPendentes },
      { id: 'arquivada', label: 'Arquivadas', total: totalArquivadas },
      { id: 'acatada', label: 'Acatadas', total: totalAcatadas }
    ];

    opcoes.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.setAttribute('aria-pressed', opt.id === filtroDenunciaAtivo ? 'true' : 'false');

      const lbl = document.createElement('span');
      lbl.textContent = opt.label;

      const cnt = document.createElement('span');
      cnt.className = 'chip-count';
      cnt.textContent = String(opt.total);

      btn.appendChild(lbl);
      btn.appendChild(cnt);

      btn.addEventListener('click', () => {
        filtroDenunciaAtivo = opt.id;
        carregarAbaDenuncias();
      });

      denunciasFiltros.appendChild(btn);
    });

    // Filtra e ordena
    const filtradas = todasDenuncias.filter(d => d.status === filtroDenunciaAtivo);

    if (filtroDenunciaAtivo === 'pendente') {
      // Fila das pendentes: da mais antiga para a mais nova
      filtradas.sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
    } else {
      // Resolvidas: mais recentes primeiro
      filtradas.sort((a, b) => {
        const da = new Date(a.resolvidaEm || a.data).getTime();
        const db = new Date(b.resolvidaEm || b.data).getTime();
        return db - da;
      });
    }

    listaDenuncias.textContent = '';

    if (filtradas.length === 0) {
      const emptyMensagens = {
        pendente: {
          icone: '✅',
          titulo: 'Nenhuma denúncia pendente',
          desc: 'A fila está limpa! Todas as denúncias da comunidade foram analisadas.'
        },
        arquivada: {
          icone: '📁',
          titulo: 'Nenhuma denúncia arquivada',
          desc: 'Não há denúncias arquivadas no histórico atual.'
        },
        acatada: {
          icone: '🛡️',
          titulo: 'Nenhuma denúncia acatada',
          desc: 'Não há denúncias acatadas registradas no momento.'
        }
      };
      const cfg = emptyMensagens[filtroDenunciaAtivo];
      listaDenuncias.appendChild(criarEstadoVazio(cfg.icone, cfg.titulo, cfg.desc));
      return;
    }

    filtradas.forEach(den => {
      listaDenuncias.appendChild(criarCardDenuncia(den));
    });
  }

  function criarCardDenuncia(den) {
    const card = document.createElement('article');
    card.className = `mod-item-card mod-denuncia-card status-${den.status}`;
    card.id = `denuncia-${den.id}`;

    // Cabeçalho com badges
    const header = document.createElement('div');
    header.className = 'mod-card-header';

    const badgesWrap = document.createElement('div');
    badgesWrap.className = 'card-badges';

    const tipoBadge = document.createElement('span');
    tipoBadge.className = 'card-cat-badge';
    tipoBadge.textContent = den.tipo === 'pergunta' ? 'Pergunta' : 'Resposta';
    badgesWrap.appendChild(tipoBadge);

    const statusBadge = document.createElement('span');
    statusBadge.className = `badge-status mod-status-${den.status}`;
    if (den.status === 'pendente') statusBadge.textContent = 'Pendente';
    else if (den.status === 'arquivada') statusBadge.textContent = 'Arquivada';
    else if (den.status === 'acatada') statusBadge.textContent = 'Acatada';
    else statusBadge.textContent = den.status;
    badgesWrap.appendChild(statusBadge);

    const motivoBadge = document.createElement('span');
    motivoBadge.className = 'mod-motivo-badge';
    motivoBadge.textContent = MOTIVOS_LABELS[den.motivo] || den.motivo;
    badgesWrap.appendChild(motivoBadge);

    header.appendChild(badgesWrap);

    const dataEl = document.createElement('span');
    dataEl.className = 'card-date';
    dataEl.title = formatarDataCompleta(den.data);
    dataEl.textContent = `🕒 ${formatarDataRelativa(den.data)} (${formatarDataCompleta(den.data)})`;
    header.appendChild(dataEl);

    card.appendChild(header);

    // Conteúdo denunciado + link para a pergunta
    const resumoBox = document.createElement('div');
    resumoBox.className = 'mod-content-preview';

    const resumo = den.itemResumo;
    const urlItem = montarUrlItem(den.tipo, den.itemId, resumo);

    if (den.tipo === 'pergunta') {
      const titleLink = document.createElement('a');
      titleLink.className = 'mod-item-link';
      if (urlItem) {
        titleLink.href = urlItem;
      } else {
        titleLink.href = 'forum.html';
      }
      titleLink.textContent = resumo ? resumo.titulo : `Pergunta ${den.itemId}`;
      resumoBox.appendChild(titleLink);

      if (resumo && resumo.texto) {
        const snippet = document.createElement('p');
        snippet.className = 'mod-item-snippet';
        snippet.textContent = resumo.texto.length > 220 ? `${resumo.texto.slice(0, 220)}…` : resumo.texto;
        resumoBox.appendChild(snippet);
      }
    } else {
      const contextLine = document.createElement('div');
      contextLine.className = 'mod-context-line';
      contextLine.appendChild(document.createTextNode('Resposta na pergunta: '));

      const parentLink = document.createElement('a');
      parentLink.className = 'mod-item-link';
      parentLink.href = urlItem || 'forum.html';
      parentLink.textContent = resumo ? (resumo.perguntaTitulo || resumo.titulo) : `Item ${den.itemId}`;
      contextLine.appendChild(parentLink);
      resumoBox.appendChild(contextLine);

      if (resumo && resumo.texto) {
        const snippet = document.createElement('p');
        snippet.className = 'mod-item-snippet';
        snippet.textContent = resumo.texto.length > 220 ? `${resumo.texto.slice(0, 220)}…` : resumo.texto;
        resumoBox.appendChild(snippet);
      }
    }

    card.appendChild(resumoBox);

    // Detalhe da denúncia (se houver)
    if (den.detalhe) {
      const detailBox = document.createElement('div');
      detailBox.className = 'mod-report-detail';
      const detailStrong = document.createElement('strong');
      detailStrong.textContent = 'Detalhe informado: ';
      const detailText = document.createElement('span');
      detailText.textContent = den.detalhe;
      detailBox.appendChild(detailStrong);
      detailBox.appendChild(detailText);
      card.appendChild(detailBox);
    }

    // Metadados (quem denunciou + resolução)
    const metaRow = document.createElement('div');
    metaRow.className = 'mod-card-meta';

    const reporterSpan = document.createElement('span');
    reporterSpan.textContent = `🚩 Denunciado por: ${den.denunciante?.nome || 'Usuário'} (${den.denunciante?.orgao || '—'})`;
    metaRow.appendChild(reporterSpan);

    if (resumo && resumo.autor) {
      const authorSpan = document.createElement('span');
      authorSpan.textContent = `👤 Autor do conteúdo: ${resumo.autor.nome} (${resumo.autor.orgao})`;
      metaRow.appendChild(authorSpan);
    }

    if (den.status !== 'pendente' && den.resolvidaPor) {
      const resSpan = document.createElement('span');
      resSpan.textContent = `🛡️ Analisada por ${den.resolvidaPor.nome} em ${formatarDataCompleta(den.resolvidaEm)}`;
      metaRow.appendChild(resSpan);
    }

    card.appendChild(metaRow);

    // Ações para denúncias pendentes
    if (den.status === 'pendente') {
      const actionsRow = document.createElement('div');
      actionsRow.className = 'mod-card-actions';

      const confirmWrap = document.createElement('div');
      confirmWrap.className = 'mod-confirm-hide-box';
      confirmWrap.hidden = true;

      const btnOcultar = document.createElement('button');
      btnOcultar.type = 'button';
      btnOcultar.className = 'btn-mod-danger';
      btnOcultar.textContent = '🚫 Ocultar conteúdo';

      const btnArquivar = document.createElement('button');
      btnArquivar.type = 'button';
      btnArquivar.className = 'btn-mod-secondary';
      btnArquivar.textContent = '📁 Manter e arquivar';

      // Formulário de confirmação + motivo curto antes de ocultar
      const confirmForm = document.createElement('form');
      confirmForm.noValidate = true;

      const confirmNotice = document.createElement('p');
      confirmNotice.className = 'mod-confirm-notice';
      confirmNotice.textContent = 'Confirmação: ao ocultar, o conteúdo deixará de ser exibido ao público (visível apenas para o autor e a moderação).';

      const motivoGroup = document.createElement('div');
      motivoGroup.className = 'form-group';

      const motivoLabel = document.createElement('label');
      motivoLabel.htmlFor = `motivo-ocultar-${den.id}`;
      motivoLabel.textContent = 'Motivo curto da ocultação:';

      const motivoInput = document.createElement('input');
      motivoInput.type = 'text';
      motivoInput.id = `motivo-ocultar-${den.id}`;
      motivoInput.maxLength = 160;
      motivoInput.required = true;
      motivoInput.value = den.motivo === 'outro' && den.detalhe
        ? den.detalhe.slice(0, 160)
        : (MOTIVOS_LABELS[den.motivo] || '');
      motivoInput.placeholder = 'Informe um motivo curto para o autor e registro...';

      motivoGroup.appendChild(motivoLabel);
      motivoGroup.appendChild(motivoInput);

      const confirmError = document.createElement('div');
      confirmError.className = 'form-error';
      confirmError.hidden = true;
      confirmError.setAttribute('role', 'alert');

      const confirmBtns = document.createElement('div');
      confirmBtns.className = 'form-actions';

      const btnConfirmarHide = document.createElement('button');
      btnConfirmarHide.type = 'submit';
      btnConfirmarHide.className = 'btn-mod-danger';
      btnConfirmarHide.textContent = 'Confirmar ocultação';

      const btnCancelarHide = document.createElement('button');
      btnCancelarHide.type = 'button';
      btnCancelarHide.className = 'btn-cancel';
      btnCancelarHide.textContent = 'Cancelar';

      btnCancelarHide.addEventListener('click', () => {
        confirmWrap.hidden = true;
        confirmError.hidden = true;
        btnOcultar.focus();
      });

      confirmBtns.appendChild(btnConfirmarHide);
      confirmBtns.appendChild(btnCancelarHide);

      confirmForm.appendChild(confirmNotice);
      confirmForm.appendChild(motivoGroup);
      confirmForm.appendChild(confirmError);
      confirmForm.appendChild(confirmBtns);
      confirmWrap.appendChild(confirmForm);

      btnOcultar.addEventListener('click', () => {
        confirmWrap.hidden = !confirmWrap.hidden;
        if (!confirmWrap.hidden) {
          confirmError.hidden = true;
          motivoInput.focus();
        }
      });

      confirmForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const motivoCurto = motivoInput.value.trim();
        if (!motivoCurto) {
          confirmError.hidden = false;
          confirmError.textContent = 'Informe um motivo curto antes de confirmar a ocultação.';
          motivoInput.focus();
          return;
        }

        try {
          btnConfirmarHide.disabled = true;
          btnArquivar.disabled = true;
          await api.resolverDenuncia(den.id, 'acatar', motivoCurto);
          await renderizarPainel();
          if (window.atualizarMenuModeracao) await window.atualizarMenuModeracao();
          mostrarMensagem('success', 'Conteúdo ocultado com sucesso e denúncia marcada como acatada.');
        } catch (err) {
          confirmError.hidden = false;
          confirmError.textContent = err.message || 'Erro ao ocultar conteúdo.';
          btnConfirmarHide.disabled = false;
          btnArquivar.disabled = false;
        }
      });

      btnArquivar.addEventListener('click', async () => {
        try {
          btnArquivar.disabled = true;
          btnOcultar.disabled = true;
          await api.resolverDenuncia(den.id, 'arquivar');
          await renderizarPainel();
          if (window.atualizarMenuModeracao) await window.atualizarMenuModeracao();
          mostrarMensagem('success', 'Conteúdo mantido e denúncia arquivada.');
        } catch (err) {
          mostrarMensagem('error', err.message || 'Erro ao arquivar denúncia.');
          btnArquivar.disabled = false;
          btnOcultar.disabled = false;
        }
      });

      actionsRow.appendChild(btnOcultar);
      actionsRow.appendChild(btnArquivar);
      card.appendChild(actionsRow);
      card.appendChild(confirmWrap);
    }

    return card;
  }

  /* ==========================================================================
     ABA 2: CONTEÚDOS OCULTOS
     ========================================================================== */

  async function carregarAbaOcultos() {
    if (!listaOcultos) return;

    const ocultos = await api.listarConteudosOcultos();
    if (countTabOcultos) {
      countTabOcultos.textContent = String(ocultos.length);
    }

    listaOcultos.textContent = '';

    if (ocultos.length === 0) {
      listaOcultos.appendChild(
        criarEstadoVazio(
          '👁️',
          'Nenhum conteúdo oculto',
          'Não há perguntas ou respostas ocultadas pela moderação no momento.'
        )
      );
      return;
    }

    ocultos.forEach(item => {
      const card = document.createElement('article');
      card.className = 'mod-item-card is-hidden';

      const header = document.createElement('div');
      header.className = 'mod-card-header';

      const badges = document.createElement('div');
      badges.className = 'card-badges';

      const tipoBadge = document.createElement('span');
      tipoBadge.className = 'card-cat-badge';
      tipoBadge.textContent = item.tipo === 'pergunta' ? 'Pergunta oculta' : 'Resposta oculta';
      badges.appendChild(tipoBadge);

      const statusBadge = document.createElement('span');
      statusBadge.className = 'badge-status status-oculta';
      statusBadge.textContent = 'Oculta';
      badges.appendChild(statusBadge);

      header.appendChild(badges);

      const dataEl = document.createElement('span');
      dataEl.className = 'card-date';
      dataEl.textContent = `🕒 Ocultado em ${formatarDataCompleta(item.ocultadoEm || item.data)}`;
      header.appendChild(dataEl);

      card.appendChild(header);

      const preview = document.createElement('div');
      preview.className = 'mod-content-preview';

      const link = document.createElement('a');
      link.className = 'mod-item-link';
      link.href = item.tipo === 'resposta'
        ? `pergunta.html?id=${encodeURIComponent(item.perguntaId)}#resposta-${encodeURIComponent(item.id)}`
        : `pergunta.html?id=${encodeURIComponent(item.perguntaId)}`;
      link.textContent = item.tipo === 'pergunta' ? item.titulo : `Resposta em: ${item.perguntaTitulo}`;
      preview.appendChild(link);

      if (item.texto) {
        const snippet = document.createElement('p');
        snippet.className = 'mod-item-snippet';
        snippet.textContent = item.texto.length > 220 ? `${item.texto.slice(0, 220)}…` : item.texto;
        preview.appendChild(snippet);
      }

      card.appendChild(preview);

      // Motivo e quem ocultou
      const bannerMotivo = document.createElement('div');
      bannerMotivo.className = 'banner-item-oculto';
      const strongMotivo = document.createElement('strong');
      strongMotivo.textContent = 'Motivo da ocultação: ';
      const spanMotivo = document.createElement('span');
      spanMotivo.textContent = item.motivoOcultacao || 'Ocultado pela moderação';
      bannerMotivo.appendChild(strongMotivo);
      bannerMotivo.appendChild(spanMotivo);
      card.appendChild(bannerMotivo);

      const metaRow = document.createElement('div');
      metaRow.className = 'mod-card-meta';

      const autorSpan = document.createElement('span');
      autorSpan.textContent = `👤 Autor: ${item.autor?.nome || 'Usuário'} (${item.autor?.orgao || '—'})`;
      metaRow.appendChild(autorSpan);

      const modSpan = document.createElement('span');
      modSpan.textContent = `🛡️ Ocultado por: ${item.ocultadoPor?.nome || 'Moderação'}`;
      metaRow.appendChild(modSpan);

      card.appendChild(metaRow);

      // Botão Restaurar
      const actions = document.createElement('div');
      actions.className = 'mod-card-actions';

      const btnRestaurar = document.createElement('button');
      btnRestaurar.type = 'button';
      btnRestaurar.className = 'btn-mod-primary';
      btnRestaurar.textContent = '👁️ Restaurar';
      btnRestaurar.addEventListener('click', async () => {
        try {
          btnRestaurar.disabled = true;
          await api.moderarItem(item.tipo, item.id, 'mostrar');
          await renderizarPainel();
          mostrarMensagem('success', `${item.tipo === 'pergunta' ? 'Pergunta' : 'Resposta'} restaurada para visualização pública.`);
        } catch (err) {
          mostrarMensagem('error', err.message || 'Erro ao restaurar conteúdo.');
          btnRestaurar.disabled = false;
        }
      });

      actions.appendChild(btnRestaurar);
      card.appendChild(actions);

      listaOcultos.appendChild(card);
    });
  }

  /* ==========================================================================
     ABA 3: PERGUNTAS FIXADAS
     ========================================================================== */

  async function carregarAbaFixadas() {
    if (!listaFixadas || !listaParaFixar) return;

    const todasPerguntas = await api.listarPerguntas({ status: 'todos' });
    const fixadas = todasPerguntas.filter(p => p.fixada);

    if (countTabFixadas) {
      countTabFixadas.textContent = String(fixadas.length);
    }

    // 1. Lista atual de perguntas fixadas
    listaFixadas.textContent = '';

    if (fixadas.length === 0) {
      listaFixadas.appendChild(
        criarEstadoVazio(
          '📌',
          'Nenhuma pergunta fixada',
          'Pesquise uma pergunta pelo título abaixo para fixá-la no topo do fórum.'
        )
      );
    } else {
      fixadas.forEach(p => {
        listaFixadas.appendChild(criarCardFixada(p, true));
      });
    }

    // 2. Lista de pesquisa pelo título para fixar
    renderizarResultadosParaFixar(todasPerguntas);
  }

  function renderizarResultadosParaFixar(todasPerguntas) {
    if (!listaParaFixar) return;

    if (clearBuscaFixar) {
      clearBuscaFixar.style.display = buscaFixarPergunta && buscaFixarPergunta.value.length > 0 ? 'inline-flex' : 'none';
    }

    const termoNorm = normalizar(termoBuscaFixar.trim());
    const candidatas = todasPerguntas.filter(p => {
      if (p.fixada || p.status === 'oculta') return false;
      if (!termoNorm) return true;
      return normalizar(p.titulo).includes(termoNorm);
    });

    listaParaFixar.textContent = '';

    if (candidatas.length === 0) {
      listaParaFixar.appendChild(
        criarEstadoVazio(
          '🔍',
          'Nenhuma pergunta disponível encontrada',
          termoNorm
            ? 'Nenhuma pergunta pública não fixada corresponde ao título pesquisado.'
            : 'Todas as perguntas públicas disponíveis já estão fixadas.'
        )
      );
      return;
    }

    candidatas.forEach(p => {
      listaParaFixar.appendChild(criarCardFixada(p, false));
    });
  }

  function criarCardFixada(pergunta, estaFixada) {
    const card = document.createElement('article');
    card.className = 'mod-item-card mod-pinned-row' + (estaFixada ? ' is-pinned' : '');

    const info = document.createElement('div');
    info.className = 'mod-pinned-info';

    const badges = document.createElement('div');
    badges.className = 'card-badges';

    if (estaFixada) {
      const pinBadge = document.createElement('span');
      pinBadge.className = 'badge-pinned';
      pinBadge.textContent = '📌 Fixada';
      badges.appendChild(pinBadge);
    }

    const catBadge = document.createElement('span');
    catBadge.className = 'card-cat-badge';
    catBadge.textContent = pergunta.categoria;
    badges.appendChild(catBadge);

    const statusBadge = document.createElement('span');
    statusBadge.className = `badge-status status-${pergunta.status}`;
    if (pergunta.status === 'aberta') statusBadge.textContent = 'Aberta';
    else if (pergunta.status === 'respondida') statusBadge.textContent = 'Respondida';
    else if (pergunta.status === 'oculta') statusBadge.textContent = 'Oculta';
    else statusBadge.textContent = pergunta.status;
    badges.appendChild(statusBadge);

    info.appendChild(badges);

    const link = document.createElement('a');
    link.className = 'mod-item-link';
    link.href = `pergunta.html?id=${encodeURIComponent(pergunta.id)}`;
    link.textContent = pergunta.titulo;
    info.appendChild(link);

    const meta = document.createElement('div');
    meta.className = 'mod-card-meta';
    meta.textContent = `👤 ${pergunta.autor?.nome || 'Usuário'} · 🕒 ${formatarDataRelativa(pergunta.data)}`;
    info.appendChild(meta);

    card.appendChild(info);

    const actions = document.createElement('div');
    actions.className = 'mod-card-actions';

    const btnTogglePin = document.createElement('button');
    btnTogglePin.type = 'button';
    btnTogglePin.className = estaFixada ? 'btn-mod-secondary' : 'btn-mod-primary';
    btnTogglePin.textContent = estaFixada ? '📌 Desafixar' : '📌 Fixar';

    btnTogglePin.addEventListener('click', async () => {
      try {
        btnTogglePin.disabled = true;
        await api.moderarItem('pergunta', pergunta.id, 'fixar');
        await renderizarPainel();
        mostrarMensagem('success', estaFixada ? 'Pergunta desafixada do topo.' : 'Pergunta fixada no topo do fórum.');
      } catch (err) {
        mostrarMensagem('error', err.message || 'Erro ao alterar fixação da pergunta.');
        btnTogglePin.disabled = false;
      }
    });

    actions.appendChild(btnTogglePin);
    card.appendChild(actions);

    return card;
  }

  if (buscaFixarPergunta) {
    buscaFixarPergunta.addEventListener('input', async () => {
      termoBuscaFixar = buscaFixarPergunta.value;
      if (usuario && usuario.papel === 'moderador') {
        const todas = await api.listarPerguntas({ status: 'todos' });
        renderizarResultadosParaFixar(todas);
      }
    });
  }

  if (clearBuscaFixar && buscaFixarPergunta) {
    clearBuscaFixar.addEventListener('click', async () => {
      buscaFixarPergunta.value = '';
      termoBuscaFixar = '';
      if (usuario && usuario.papel === 'moderador') {
        const todas = await api.listarPerguntas({ status: 'todos' });
        renderizarResultadosParaFixar(todas);
      }
      buscaFixarPergunta.focus();
    });
  }

  /* ==========================================================================
     ABA 4: REGISTRO DE AÇÕES
     ========================================================================== */

  async function carregarAbaRegistro() {
    if (!tbodyRegistro || !registroTableWrap || !registroEmptyState) return;

    const registros = await api.listarRegistro();
    tbodyRegistro.textContent = '';

    if (registros.length === 0) {
      registroTableWrap.hidden = true;
      registroEmptyState.textContent = '';
      registroEmptyState.appendChild(
        criarEstadoVazio(
          '📋',
          'Nenhuma ação registrada',
          'As ações de moderação realizadas aparecerão listadas nesta tabela.'
        )
      );
      registroEmptyState.hidden = false;
      return;
    }

    registroTableWrap.hidden = false;
    registroEmptyState.hidden = true;

    registros.forEach(reg => {
      const tr = document.createElement('tr');

      // Data
      const tdData = document.createElement('td');
      tdData.className = 'col-data';
      tdData.textContent = formatarDataCompleta(reg.data);
      tdData.title = formatarDataRelativa(reg.data);
      tr.appendChild(tdData);

      // Moderador
      const tdMod = document.createElement('td');
      tdMod.textContent = reg.moderador?.nome || 'Moderador';
      tr.appendChild(tdMod);

      // Ação
      const tdAcao = document.createElement('td');
      const acaoBadge = document.createElement('span');
      acaoBadge.className = `mod-acao-badge acao-${reg.acao}`;
      acaoBadge.textContent = ACOES_LABELS[reg.acao] || reg.acao;
      tdAcao.appendChild(acaoBadge);
      tr.appendChild(tdAcao);

      // Item
      const tdItem = document.createElement('td');
      tdItem.className = 'col-item';
      const resumo = reg.itemResumo;
      const url = montarUrlItem(reg.tipo, reg.itemId, resumo);
      const tipoLabel = reg.tipo === 'pergunta' ? 'Pergunta: ' : 'Resposta: ';

      tdItem.appendChild(document.createTextNode(tipoLabel));

      if (resumo && resumo.existe && url) {
        const link = document.createElement('a');
        link.className = 'mod-table-link';
        link.href = url;
        const labelTexto = reg.tipo === 'pergunta'
          ? resumo.titulo
          : (resumo.texto || resumo.perguntaTitulo || reg.itemId);
        link.textContent = labelTexto.length > 70 ? `${labelTexto.slice(0, 70)}…` : labelTexto;
        tdItem.appendChild(link);
      } else {
        const spanId = document.createElement('span');
        spanId.textContent = resumo?.titulo || reg.itemId;
        tdItem.appendChild(spanId);
      }
      tr.appendChild(tdItem);

      // Motivo
      const tdMotivo = document.createElement('td');
      tdMotivo.textContent = reg.motivo || '—';
      tr.appendChild(tdMotivo);

      tbodyRegistro.appendChild(tr);
    });
  }

  /* ==========================================================================
     INICIALIZAÇÃO
     ========================================================================== */

  renderizarPerfilAtivo();
  await renderizarPainel();
});
