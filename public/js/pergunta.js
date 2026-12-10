/**
 * Lógica da Página de Detalhe da Pergunta (js/pergunta.js)
 * Protótipo SEI Bahia - Etapa 2
 * 
 * REGRAS DE SEGURANÇA E ACESSIBILIDADE:
 * - Apenas js/api.js acessa o localStorage (chamadas via window.SEIForumAPI).
 * - Todo texto inserido com textContent, nunca innerHTML.
 * - Caminhos relativos, sem barra inicial.
 * - Anúncios dinâmicos para leitores de tela via aria-live.
 */

document.addEventListener('DOMContentLoaded', async () => {
  'use strict';

  const api = window.SEIForumAPI;
  if (!api) {
    console.error('Módulo SEIForumAPI não encontrado. Certifique-se de que js/api.js foi carregado.');
    return;
  }

  // Extrai o parâmetro ID da URL
  const urlParams = new URLSearchParams(window.location.search);
  const perguntaId = urlParams.get('id');

  // Elementos do DOM
  const feedbackRegion = document.getElementById('feedbackRegion');
  const profileSelector = document.getElementById('profileSelector');
  const activeProfileBadge = document.getElementById('activeProfileBadge');

  const perguntaNaoEncontrada = document.getElementById('perguntaNaoEncontrada');
  const perguntaConteudo = document.getElementById('perguntaConteudo');

  // Bloco da Pergunta
  const blocoPergunta = document.getElementById('blocoPergunta');
  const perguntaBadgePinned = document.getElementById('perguntaBadgePinned');
  const perguntaCategoriaChip = document.getElementById('perguntaCategoriaChip');
  const perguntaStatusBadge = document.getElementById('perguntaStatusBadge');
  const perguntaHeaderActions = document.getElementById('perguntaHeaderActions');
  const perguntaModActions = document.getElementById('perguntaModActions');
  const perguntaTitulo = document.getElementById('perguntaTitulo');
  const perguntaTexto = document.getElementById('perguntaTexto');
  const containerEditarPergunta = document.getElementById('containerEditarPergunta');
  const perguntaAutorNome = document.getElementById('perguntaAutorNome');
  const perguntaDataRelativa = document.getElementById('perguntaDataRelativa');
  const perguntaEditadaInfo = document.getElementById('perguntaEditadaInfo');

  // Seção de Respostas
  const contagemRespostasBadge = document.getElementById('contagemRespostasBadge');
  const listaRespostas = document.getElementById('listaRespostas');
  const emptyRepliesBox = document.getElementById('emptyRepliesBox');

  // Seção de Nova Resposta
  const authNoticeBox = document.getElementById('authNoticeBox');
  const btnQuickLogin = document.getElementById('btnQuickLogin');
  const formNovaRespostaWrapper = document.getElementById('formNovaRespostaWrapper');
  const formNovaResposta = document.getElementById('formNovaResposta');
  const labelNovaResposta = document.getElementById('labelNovaResposta');
  const textoNovaResposta = document.getElementById('textoNovaResposta');
  const novaRespostaCharCount = document.getElementById('novaRespostaCharCount');
  const erroNovaResposta = document.getElementById('erroNovaResposta');
  const btnSubmitResposta = document.getElementById('btnSubmitResposta');

  // Estado Local
  let usuario = await api.usuarioAtual();
  let perguntaAtual = null;
  let idsDenunciados = new Set();

  /* ==========================================================================
     UTILITÁRIOS E ACESSIBILIDADE
     ========================================================================== */

  function criarBoxFormularioDenuncia({ tipo, itemId, onSuccess, onCancel }) {
    const box = document.createElement('div');
    box.className = 'report-form-box';

    const titleEl = document.createElement('h4');
    titleEl.textContent = tipo === 'pergunta' ? 'Denunciar esta pergunta' : 'Denunciar esta resposta';
    box.appendChild(titleEl);

    const descEl = document.createElement('p');
    descEl.className = 'report-desc';
    descEl.textContent = 'Selecione o motivo da denúncia para análise da moderação:';
    box.appendChild(descEl);

    const form = document.createElement('form');
    form.noValidate = true;

    const motivos = [
      { id: 'ofensivo', label: 'Conteúdo ofensivo ou desrespeitoso' },
      { id: 'dados_sigilosos', label: 'Dados pessoais ou sigilosos' },
      { id: 'spam', label: 'Spam ou propaganda indevida' },
      { id: 'fora_do_tema', label: 'Fora do tema do SEI Bahia' },
      { id: 'outro', label: 'Outro motivo' }
    ];

    const radiosGroup = document.createElement('div');
    radiosGroup.className = 'report-radios-list';

    const groupName = `motivo-denuncia-${tipo}-${itemId}`;

    motivos.forEach((m, idx) => {
      const label = document.createElement('label');
      label.className = 'report-radio-label';

      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = groupName;
      radio.value = m.id;
      if (idx === 0) radio.checked = true;

      const spanText = document.createElement('span');
      spanText.textContent = m.label;

      label.appendChild(radio);
      label.appendChild(spanText);
      radiosGroup.appendChild(label);
    });
    form.appendChild(radiosGroup);

    // Campo detalhe
    const detalheGroup = document.createElement('div');
    detalheGroup.className = 'form-group report-detail-group';

    const detalheLabel = document.createElement('label');
    detalheLabel.htmlFor = `detalhe-input-${tipo}-${itemId}`;
    detalheLabel.textContent = 'Detalhamento (obrigatório se selecionado "Outro motivo"):';

    const detalheTextarea = document.createElement('textarea');
    detalheTextarea.id = `detalhe-input-${tipo}-${itemId}`;
    detalheTextarea.rows = 2;
    detalheTextarea.maxLength = 300;
    detalheTextarea.placeholder = 'Explique o motivo em até 300 caracteres...';

    const detalheCounter = document.createElement('div');
    detalheCounter.className = 'char-counter';
    const detalheCountSpan = document.createElement('span');
    detalheCountSpan.textContent = '0';
    detalheCounter.appendChild(detalheCountSpan);
    detalheCounter.appendChild(document.createTextNode(' / 300 caracteres'));

    detalheTextarea.addEventListener('input', () => {
      detalheCountSpan.textContent = String(detalheTextarea.value.length);
    });

    detalheGroup.appendChild(detalheLabel);
    detalheGroup.appendChild(detalheTextarea);
    detalheGroup.appendChild(detalheCounter);
    form.appendChild(detalheGroup);

    // Erro
    const errorBox = document.createElement('div');
    errorBox.className = 'form-error';
    errorBox.hidden = true;
    errorBox.setAttribute('role', 'alert');
    errorBox.setAttribute('aria-live', 'polite');
    form.appendChild(errorBox);

    // Ações
    const actions = document.createElement('div');
    actions.className = 'form-actions';

    const btnSubmit = document.createElement('button');
    btnSubmit.type = 'submit';
    btnSubmit.className = 'btn-submit';
    btnSubmit.textContent = 'Enviar denúncia';

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.className = 'btn-cancel';
    btnCancel.textContent = 'Cancelar';

    btnCancel.addEventListener('click', (e) => {
      e.stopPropagation();
      if (onCancel) onCancel();
    });

    actions.appendChild(btnSubmit);
    actions.appendChild(btnCancel);
    form.appendChild(actions);

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      errorBox.hidden = true;
      errorBox.textContent = '';

      const checkedRadio = form.querySelector(`input[name="${groupName}"]:checked`);
      const motivo = checkedRadio ? checkedRadio.value : 'outro';
      const detalhe = detalheTextarea.value.trim();

      if (motivo === 'outro' && !detalhe) {
        errorBox.hidden = false;
        errorBox.textContent = 'O detalhamento é obrigatório quando o motivo for "Outro".';
        detalheTextarea.focus();
        return;
      }

      try {
        btnSubmit.disabled = true;
        await api.denunciar({ tipo, itemId, motivo, detalhe });
        anunciar('Denúncia enviada. Obrigado.');
        if (onSuccess) onSuccess();
      } catch (err) {
        errorBox.hidden = false;
        errorBox.textContent = err.message || 'Erro ao enviar a denúncia.';
        btnSubmit.disabled = false;
      }
    });

    box.appendChild(form);
    return box;
  }

  function anunciar(mensagem) {
    if (feedbackRegion) {
      feedbackRegion.textContent = '';
      setTimeout(() => {
        feedbackRegion.textContent = mensagem;
      }, 50);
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

  function ehMesmoAutor(usr, autorItem) {
    if (!usr || !autorItem) return false;
    if (usr.id && autorItem.id && usr.id === autorItem.id) return true;
    if (usr.nome && autorItem.nome && usr.nome.trim().toLowerCase() === autorItem.nome.trim().toLowerCase()) return true;
    return false;
  }

  /* ==========================================================================
     SIMULADOR DE PERFIL
     ========================================================================== */

  function renderizarPerfilAtivo() {
    if (profileSelector) {
      profileSelector.value = usuario.id || usuario.papel;
    }

    if (activeProfileBadge) {
      activeProfileBadge.textContent = '';

      const badgeIcon = document.createElement('span');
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

  async function trocarPerfil(novoPerfilId) {
    try {
      usuario = await api.entrar(novoPerfilId);
      renderizarPerfilAtivo();
      await carregarPerguntaERespostas();
      if (window.atualizarMenuModeracao) await window.atualizarMenuModeracao();
      anunciar(`Perfil alternado para ${usuario.nome} (${usuario.papel}).`);
    } catch (err) {
      console.error('Erro ao alternar perfil:', err);
    }
  }

  if (profileSelector) {
    profileSelector.addEventListener('change', async (e) => {
      await trocarPerfil(e.target.value);
    });
  }

  if (btnQuickLogin) {
    btnQuickLogin.addEventListener('click', async () => {
      await trocarPerfil('usuario');
    });
  }

  const btnResetDados = document.getElementById('btnResetDados');
  if (btnResetDados) {
    btnResetDados.addEventListener('click', async () => {
      const confirmacao = window.confirm(
        'Deseja restaurar as perguntas e respostas originais de exemplo do protótipo?\n\nTodas as alterações salvas neste navegador serão reiniciadas para o padrão inicial.'
      );
      if (!confirmacao) return;

      try {
        await api.resetarDados();
        await carregarPerguntaERespostas();
        if (window.atualizarMenuModeracao) await window.atualizarMenuModeracao();
        anunciar('Dados originais de demonstração restaurados com sucesso.');
      } catch (err) {
        console.error('Erro ao resetar dados:', err);
      }
    });
  }

  /* ==========================================================================
     CARREGAMENTO E RENDERIZAÇÃO DA PÁGINA DA PERGUNTA
     ========================================================================== */

  async function carregarPerguntaERespostas() {
    if (!perguntaId) {
      mostrarNaoEncontrada();
      return;
    }

    perguntaAtual = await api.obterPergunta(perguntaId);

    // Se o id não existir ou a pergunta estiver oculta e o perfil não tiver permissão:
    if (!perguntaAtual) {
      mostrarNaoEncontrada();
      return;
    }

    idsDenunciados = await api.listarIdsDenunciadosPorMim();

    // Pergunta encontrada
    if (perguntaNaoEncontrada) perguntaNaoEncontrada.hidden = true;
    if (perguntaConteudo) perguntaConteudo.style.display = 'flex';

    // Atualiza o título da página
    document.title = `${perguntaAtual.titulo} · Fórum SEI Bahia`;

    renderizarBlocoPergunta();
    await renderizarSecaoRespostas();
    renderizarFormularioResposta();
  }

  function mostrarNaoEncontrada() {
    if (perguntaNaoEncontrada) perguntaNaoEncontrada.hidden = false;
    if (perguntaConteudo) perguntaConteudo.style.display = 'none';
    document.title = 'Pergunta não encontrada · Fórum SEI Bahia';
  }

  /* ==========================================================================
     BLOCO DA PERGUNTA
     ========================================================================== */

  function renderizarBlocoPergunta() {
    if (!perguntaAtual) return;

    // Faixa de Conteúdo Oculto (visível para o autor e para o moderador)
    const bannerExistente = blocoPergunta?.querySelector('.banner-item-oculto');
    if (bannerExistente) bannerExistente.remove();

    if (perguntaAtual.status === 'oculta' && blocoPergunta) {
      const bannerOculto = document.createElement('div');
      bannerOculto.className = 'banner-item-oculto';
      bannerOculto.setAttribute('role', 'alert');
      const bannerIcon = document.createElement('span');
      bannerIcon.setAttribute('aria-hidden', 'true');
      bannerIcon.textContent = '🚫 ';
      const bannerStrong = document.createElement('strong');
      bannerStrong.textContent = 'Ocultado pela moderação: ';
      const bannerMotivo = document.createElement('span');
      bannerMotivo.textContent = perguntaAtual.motivoOcultacao || 'Conteúdo em moderação.';
      bannerOculto.appendChild(bannerIcon);
      bannerOculto.appendChild(bannerStrong);
      bannerOculto.appendChild(bannerMotivo);
      blocoPergunta.insertBefore(bannerOculto, blocoPergunta.firstChild);
    }

    // Estilos de destaque do cartão
    if (blocoPergunta) {
      if (perguntaAtual.fixada) {
        blocoPergunta.classList.add('is-pinned');
      } else {
        blocoPergunta.classList.remove('is-pinned');
      }

      if (perguntaAtual.status === 'oculta') {
        blocoPergunta.classList.add('is-hidden');
      } else {
        blocoPergunta.classList.remove('is-hidden');
      }
    }

    // Selo de Fixada
    if (perguntaBadgePinned) {
      perguntaBadgePinned.hidden = !perguntaAtual.fixada;
    }

    // Categoria
    if (perguntaCategoriaChip) {
      perguntaCategoriaChip.textContent = perguntaAtual.categoria;
    }

    // Status
    if (perguntaStatusBadge) {
      perguntaStatusBadge.className = `badge-status status-${perguntaAtual.status}`;
      if (perguntaAtual.status === 'aberta') {
        perguntaStatusBadge.textContent = 'Aberta';
      } else if (perguntaAtual.status === 'respondida') {
        perguntaStatusBadge.textContent = 'Respondida';
      } else if (perguntaAtual.status === 'oculta') {
        perguntaStatusBadge.textContent = 'Oculta';
      } else {
        perguntaStatusBadge.textContent = perguntaAtual.status;
      }
    }

    // Título e Texto
    if (perguntaTitulo) {
      perguntaTitulo.textContent = perguntaAtual.titulo;
    }
    if (perguntaTexto) {
      perguntaTexto.textContent = perguntaAtual.texto;
    }

    // Autor e Data
    if (perguntaAutorNome) {
      perguntaAutorNome.textContent = `${perguntaAtual.autor.nome} (${perguntaAtual.autor.orgao})`;
    }
    if (perguntaDataRelativa) {
      perguntaDataRelativa.textContent = formatarDataRelativa(perguntaAtual.data);
      perguntaDataRelativa.title = formatarDataCompleta(perguntaAtual.data);
    }
    if (perguntaEditadaInfo) {
      if (perguntaAtual.editadaEm) {
        perguntaEditadaInfo.hidden = false;
        perguntaEditadaInfo.textContent = `· Editada ${formatarDataRelativa(perguntaAtual.editadaEm)}`;
        perguntaEditadaInfo.title = `Editada em: ${formatarDataCompleta(perguntaAtual.editadaEm)}`;
      } else {
        perguntaEditadaInfo.hidden = true;
      }
    }

    // Limpa botão anterior e container de edição antes de checar permissões
    const btnEditarExistente = document.getElementById('btnEditarPergunta');
    if (btnEditarExistente) {
      btnEditarExistente.remove();
    }
    if (containerEditarPergunta) {
      containerEditarPergunta.innerHTML = '';
    }

    // Permissão para "Editar pergunta": somente o autor da pergunta
    const podeEditarPergunta = usuario.papel !== 'visitante' && ehMesmoAutor(usuario, perguntaAtual.autor);

    if (podeEditarPergunta) {
      // 1. Criação dinâmica do botão "Editar pergunta"
      const btnEditarPergunta = document.createElement('button');
      btnEditarPergunta.type = 'button';
      btnEditarPergunta.className = 'btn-action-pill';
      btnEditarPergunta.id = 'btnEditarPergunta';
      btnEditarPergunta.setAttribute('aria-expanded', 'false');
      btnEditarPergunta.setAttribute('aria-controls', 'formEditarPerguntaWrap');
      btnEditarPergunta.setAttribute('aria-label', `Editar pergunta: ${perguntaAtual.titulo}`);
      btnEditarPergunta.textContent = '✏️ Editar pergunta';

      // 2. Criação dinâmica do formulário inline (começa com hidden)
      const formEditarPerguntaWrap = document.createElement('div');
      formEditarPerguntaWrap.className = 'inline-edit-box';
      formEditarPerguntaWrap.id = 'formEditarPerguntaWrap';
      formEditarPerguntaWrap.hidden = true;

      const formEditarPergunta = document.createElement('form');
      formEditarPergunta.id = 'formEditarPergunta';
      formEditarPergunta.noValidate = true;

      // Grupo Título
      const groupTitulo = document.createElement('div');
      groupTitulo.className = 'form-group';
      const labelTitulo = document.createElement('label');
      labelTitulo.htmlFor = 'editPerguntaTitulo';
      labelTitulo.appendChild(document.createTextNode('Título da pergunta '));
      const reqTitulo = document.createElement('span');
      reqTitulo.className = 'req';
      reqTitulo.setAttribute('aria-hidden', 'true');
      reqTitulo.textContent = '*';
      labelTitulo.appendChild(reqTitulo);

      const inputTitulo = document.createElement('input');
      inputTitulo.type = 'text';
      inputTitulo.id = 'editPerguntaTitulo';
      inputTitulo.name = 'titulo';
      inputTitulo.maxLength = 120;
      inputTitulo.required = true;
      inputTitulo.value = perguntaAtual.titulo;
      inputTitulo.setAttribute('aria-describedby', 'editPerguntaTituloCount');

      const countTituloWrap = document.createElement('div');
      countTituloWrap.className = 'char-counter';
      const countTituloSpan = document.createElement('span');
      countTituloSpan.id = 'editPerguntaTituloCount';
      countTituloSpan.textContent = String(perguntaAtual.titulo.length);
      countTituloWrap.appendChild(countTituloSpan);
      countTituloWrap.appendChild(document.createTextNode(' / 120 caracteres'));

      inputTitulo.addEventListener('input', () => {
        countTituloSpan.textContent = String(inputTitulo.value.length);
      });

      groupTitulo.appendChild(labelTitulo);
      groupTitulo.appendChild(inputTitulo);
      groupTitulo.appendChild(countTituloWrap);

      // Grupo Categoria
      const groupCategoria = document.createElement('div');
      groupCategoria.className = 'form-group';
      const labelCategoria = document.createElement('label');
      labelCategoria.htmlFor = 'editPerguntaCategoria';
      labelCategoria.appendChild(document.createTextNode('Categoria '));
      const reqCategoria = document.createElement('span');
      reqCategoria.className = 'req';
      reqCategoria.setAttribute('aria-hidden', 'true');
      reqCategoria.textContent = '*';
      labelCategoria.appendChild(reqCategoria);

      const selectCategoria = document.createElement('select');
      selectCategoria.id = 'editPerguntaCategoria';
      selectCategoria.name = 'categoria';
      selectCategoria.required = true;

      const categorias = api.CATEGORIAS || ['Acesso', 'Processos', 'Documentos', 'Blocos', 'Busca', 'Usuários externos'];
      categorias.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        if (cat === perguntaAtual.categoria) opt.selected = true;
        selectCategoria.appendChild(opt);
      });

      groupCategoria.appendChild(labelCategoria);
      groupCategoria.appendChild(selectCategoria);

      // Grupo Texto
      const groupTexto = document.createElement('div');
      groupTexto.className = 'form-group';
      const labelTexto = document.createElement('label');
      labelTexto.htmlFor = 'editPerguntaTexto';
      labelTexto.appendChild(document.createTextNode('Texto detalhado da dúvida '));
      const reqTexto = document.createElement('span');
      reqTexto.className = 'req';
      reqTexto.setAttribute('aria-hidden', 'true');
      reqTexto.textContent = '*';
      labelTexto.appendChild(reqTexto);

      const textareaTexto = document.createElement('textarea');
      textareaTexto.id = 'editPerguntaTexto';
      textareaTexto.name = 'texto';
      textareaTexto.rows = 6;
      textareaTexto.maxLength = 2000;
      textareaTexto.required = true;
      textareaTexto.value = perguntaAtual.texto;
      textareaTexto.setAttribute('aria-describedby', 'editPerguntaTextoCount');

      const countTextoWrap = document.createElement('div');
      countTextoWrap.className = 'char-counter';
      const countTextoSpan = document.createElement('span');
      countTextoSpan.id = 'editPerguntaTextoCount';
      countTextoSpan.textContent = String(perguntaAtual.texto.length);
      countTextoWrap.appendChild(countTextoSpan);
      countTextoWrap.appendChild(document.createTextNode(' / 2000 caracteres'));

      textareaTexto.addEventListener('input', () => {
        countTextoSpan.textContent = String(textareaTexto.value.length);
      });

      groupTexto.appendChild(labelTexto);
      groupTexto.appendChild(textareaTexto);
      groupTexto.appendChild(countTextoWrap);

      // Erro
      const errorBox = document.createElement('div');
      errorBox.className = 'form-error';
      errorBox.id = 'erroEditarPergunta';
      errorBox.hidden = true;
      errorBox.setAttribute('role', 'alert');
      errorBox.setAttribute('aria-live', 'polite');

      // Botões de Ação
      const actionsWrap = document.createElement('div');
      actionsWrap.className = 'form-actions';

      const btnSalvar = document.createElement('button');
      btnSalvar.type = 'submit';
      btnSalvar.className = 'btn-submit';
      btnSalvar.textContent = 'Salvar alterações';

      const btnCancelar = document.createElement('button');
      btnCancelar.type = 'button';
      btnCancelar.className = 'btn-cancel';
      btnCancelar.id = 'btnCancelarEditarPergunta';
      btnCancelar.textContent = 'Cancelar';

      actionsWrap.appendChild(btnSalvar);
      actionsWrap.appendChild(btnCancelar);

      formEditarPergunta.appendChild(groupTitulo);
      formEditarPergunta.appendChild(groupCategoria);
      formEditarPergunta.appendChild(groupTexto);
      formEditarPergunta.appendChild(errorBox);
      formEditarPergunta.appendChild(actionsWrap);
      formEditarPerguntaWrap.appendChild(formEditarPergunta);

      if (containerEditarPergunta) {
        containerEditarPergunta.appendChild(formEditarPerguntaWrap);
      }

      function abrirEdicao() {
        formEditarPerguntaWrap.hidden = false;
        btnEditarPergunta.setAttribute('aria-expanded', 'true');
        inputTitulo.value = perguntaAtual.titulo;
        countTituloSpan.textContent = String(inputTitulo.value.length);
        selectCategoria.value = perguntaAtual.categoria;
        textareaTexto.value = perguntaAtual.texto;
        countTextoSpan.textContent = String(textareaTexto.value.length);
        errorBox.hidden = true;
        errorBox.textContent = '';
        inputTitulo.focus();
      }

      function fecharEdicao() {
        formEditarPerguntaWrap.hidden = true;
        btnEditarPergunta.setAttribute('aria-expanded', 'false');
        btnEditarPergunta.focus();
        errorBox.hidden = true;
        errorBox.textContent = '';
      }

      btnEditarPergunta.addEventListener('click', () => {
        if (formEditarPerguntaWrap.hidden) {
          abrirEdicao();
        } else {
          fecharEdicao();
        }
      });

      btnCancelar.addEventListener('click', fecharEdicao);

      formEditarPergunta.addEventListener('submit', async (e) => {
        e.preventDefault();
        const titulo = inputTitulo.value.trim();
        const categoria = selectCategoria.value.trim();
        const texto = textareaTexto.value.trim();

        if (errorBox) errorBox.hidden = true;

        try {
          btnSalvar.disabled = true;
          const atualizada = await api.editarPergunta(perguntaAtual.id, { titulo, texto, categoria });
          perguntaAtual = atualizada;
          fecharEdicao();
          renderizarBlocoPergunta();
          anunciar('Pergunta atualizada com sucesso!');
        } catch (err) {
          errorBox.hidden = false;
          errorBox.textContent = err.message || 'Erro ao atualizar a pergunta.';
        } finally {
          btnSalvar.disabled = false;
        }
      });

      // Insere o botão na barra de ações
      if (perguntaHeaderActions) {
        if (perguntaModActions && perguntaModActions.parentNode === perguntaHeaderActions) {
          perguntaHeaderActions.insertBefore(btnEditarPergunta, perguntaModActions);
        } else {
          perguntaHeaderActions.appendChild(btnEditarPergunta);
        }
      }
    }

    // Ações de moderação para Moderador
    if (perguntaModActions) {
      perguntaModActions.innerHTML = '';
      if (usuario.papel === 'moderador') {
        perguntaModActions.style.display = 'inline-flex';

        // Botão Fixar / Desafixar
        const btnFixar = document.createElement('button');
        btnFixar.type = 'button';
        btnFixar.className = 'btn-action-pill';
        btnFixar.textContent = perguntaAtual.fixada ? '📌 Desafixar' : '📌 Fixar';
        btnFixar.setAttribute('aria-label', perguntaAtual.fixada ? 'Desafixar esta pergunta do topo' : 'Fixar esta pergunta no topo');
        btnFixar.addEventListener('click', async () => {
          await api.moderarItem('pergunta', perguntaAtual.id, 'fixar');
          anunciar(perguntaAtual.fixada ? 'Pergunta desafixada.' : 'Pergunta fixada no topo.');
          await carregarPerguntaERespostas();
        });
        perguntaModActions.appendChild(btnFixar);

        // Botão Ocultar / Mostrar
        const btnOcultar = document.createElement('button');
        btnOcultar.type = 'button';
        btnOcultar.className = 'btn-action-pill';
        const estaOculta = perguntaAtual.status === 'oculta';
        btnOcultar.textContent = estaOculta ? '👁️ Mostrar' : '🚫 Ocultar';
        btnOcultar.setAttribute('aria-label', estaOculta ? 'Tornar pergunta pública' : 'Ocultar pergunta da visão pública');
        btnOcultar.addEventListener('click', async () => {
          const acao = estaOculta ? 'mostrar' : 'ocultar';
          let motivo = '';
          if (acao === 'ocultar') {
            const respPrompt = window.prompt(
              'Motivo da ocultação desta pergunta:',
              'Conteúdo em desacordo com as diretrizes do fórum'
            );
            if (respPrompt === null) return;
            motivo = respPrompt.trim() || 'Ocultado pela moderação';
          }
          await api.moderarItem('pergunta', perguntaAtual.id, acao, motivo);
          anunciar(acao === 'mostrar' ? 'Pergunta tornada pública.' : 'Pergunta ocultada.');
          await carregarPerguntaERespostas();
        });
        perguntaModActions.appendChild(btnOcultar);
      } else {
        perguntaModActions.style.display = 'none';
      }
    }

    // Botão Denunciar pergunta (só usuário e moderador, nunca o próprio autor)
    const btnDenunciarExistente = document.getElementById('btnDenunciarPergunta');
    if (btnDenunciarExistente) btnDenunciarExistente.remove();

    const containerDenunciaExistente = document.getElementById('containerDenunciaPergunta');
    if (containerDenunciaExistente) containerDenunciaExistente.remove();

    const podeDenunciarPergunta = usuario.papel !== 'visitante' && !ehMesmoAutor(usuario, perguntaAtual.autor);
    if (podeDenunciarPergunta) {
      const jaReportou = idsDenunciados && idsDenunciados.has(`pergunta:${perguntaAtual.id}`);
      const btnDenunciarPergunta = document.createElement('button');
      btnDenunciarPergunta.id = 'btnDenunciarPergunta';
      btnDenunciarPergunta.type = 'button';
      btnDenunciarPergunta.className = 'btn-report' + (jaReportou ? ' is-reported' : '');
      btnDenunciarPergunta.textContent = jaReportou ? '🚩 Denunciado' : '🚩 Denunciar';
      btnDenunciarPergunta.disabled = !!jaReportou;
      btnDenunciarPergunta.setAttribute('aria-label', jaReportou ? 'Esta pergunta já foi denunciada por você' : 'Denunciar esta pergunta');

      const containerDenuncia = document.createElement('div');
      containerDenuncia.id = 'containerDenunciaPergunta';
      containerDenuncia.className = 'report-form-container';
      containerDenuncia.hidden = true;

      btnDenunciarPergunta.addEventListener('click', () => {
        const abrindo = containerDenuncia.hidden;
        if (abrindo) {
          containerDenuncia.hidden = false;
          containerDenuncia.innerHTML = '';
          const formBox = criarBoxFormularioDenuncia({
            tipo: 'pergunta',
            itemId: perguntaAtual.id,
            onSuccess: () => {
              if (idsDenunciados) idsDenunciados.add(`pergunta:${perguntaAtual.id}`);
              btnDenunciarPergunta.textContent = '🚩 Denunciado';
              btnDenunciarPergunta.disabled = true;
              btnDenunciarPergunta.classList.add('is-reported');
              containerDenuncia.hidden = true;
              containerDenuncia.innerHTML = '';
              if (window.atualizarMenuModeracao) window.atualizarMenuModeracao();
            },
            onCancel: () => {
              containerDenuncia.hidden = true;
              containerDenuncia.innerHTML = '';
              btnDenunciarPergunta.focus();
            }
          });
          containerDenuncia.appendChild(formBox);
        } else {
          containerDenuncia.hidden = true;
          containerDenuncia.innerHTML = '';
        }
      });

      if (perguntaHeaderActions) {
        perguntaHeaderActions.appendChild(btnDenunciarPergunta);
      }
      if (blocoPergunta) {
        blocoPergunta.appendChild(containerDenuncia);
      }
    }
  }

  /* ==========================================================================
     SEÇÃO E LISTA DE RESPOSTAS
     ========================================================================== */

  async function renderizarSecaoRespostas() {
    if (!perguntaAtual || !listaRespostas) return;

    listaRespostas.innerHTML = '';
    const respostas = await api.listarRespostas(perguntaAtual.id);

    if (contagemRespostasBadge) {
      contagemRespostasBadge.textContent = `(${respostas.length})`;
    }

    if (respostas.length === 0) {
      if (emptyRepliesBox) emptyRepliesBox.hidden = false;
      return;
    }

    if (emptyRepliesBox) emptyRepliesBox.hidden = true;

    // Permissões em relação à pergunta
    const ehModerador = usuario.papel === 'moderador';
    const ehAutorPergunta = ehMesmoAutor(usuario, perguntaAtual.autor);
    const ehVisitante = usuario.papel === 'visitante';

    respostas.forEach(resp => {
      const card = criarCardResposta(resp, {
        ehModerador,
        ehAutorPergunta,
        ehVisitante
      });
      listaRespostas.appendChild(card);
    });
  }

  function criarCardResposta(resp, { ehModerador, ehAutorPergunta, ehVisitante }) {
    const card = document.createElement('article');
    card.className = 'response-card';
    card.id = `resposta-${resp.id}`;

    if (resp.verificada) {
      card.classList.add('response-verified');
    }
    if (resp.resolveu) {
      card.classList.add('response-resolved');
    }
    if (resp.status === 'oculta') {
      card.classList.add('is-hidden');
      const bannerOculto = document.createElement('div');
      bannerOculto.className = 'banner-item-oculto';
      bannerOculto.setAttribute('role', 'alert');
      const bannerIcon = document.createElement('span');
      bannerIcon.setAttribute('aria-hidden', 'true');
      bannerIcon.textContent = '🚫 ';
      const bannerStrong = document.createElement('strong');
      bannerStrong.textContent = 'Ocultado pela moderação: ';
      const bannerMotivo = document.createElement('span');
      bannerMotivo.textContent = resp.motivoOcultacao || 'Conteúdo em moderação.';
      bannerOculto.appendChild(bannerIcon);
      bannerOculto.appendChild(bannerStrong);
      bannerOculto.appendChild(bannerMotivo);
      card.appendChild(bannerOculto);
    }

    // Cabeçalho da Resposta: Autor, Data e Selos
    const header = document.createElement('div');
    header.className = 'response-header';

    const authorBox = document.createElement('div');
    authorBox.className = 'response-author-box';

    const authorEl = document.createElement('span');
    authorEl.className = 'response-author-name';
    const authorIcon = document.createElement('span');
    authorIcon.setAttribute('aria-hidden', 'true');
    authorIcon.textContent = resp.autor.papel === 'moderador' ? '🛡️ ' : '👤 ';
    const authorName = document.createElement('span');
    authorName.textContent = resp.autor.nome;
    const authorOrg = document.createElement('span');
    authorOrg.className = 'response-author-org';
    authorOrg.textContent = ` · ${resp.autor.orgao}`;

    authorEl.appendChild(authorIcon);
    authorEl.appendChild(authorName);
    authorEl.appendChild(authorOrg);
    authorBox.appendChild(authorEl);

    // Data relativa
    const dateEl = document.createElement('span');
    dateEl.className = 'response-date';
    dateEl.title = formatarDataCompleta(resp.data);
    const dateIcon = document.createElement('span');
    dateIcon.setAttribute('aria-hidden', 'true');
    dateIcon.textContent = '🕒 ';
    const dateText = document.createElement('span');
    dateText.textContent = formatarDataRelativa(resp.data);
    dateEl.appendChild(dateIcon);
    dateEl.appendChild(dateText);
    authorBox.appendChild(dateEl);

    header.appendChild(authorBox);

    // Badges da Resposta: "Resposta oficial verificada", "Resolveu minha dúvida" e "Oculta"
    const badgesWrap = document.createElement('div');
    badgesWrap.className = 'response-badges-wrap';

    // 1. Selo "Resposta oficial verificada" (verde da paleta, ícone de escudo com check, destaque maior)
    if (resp.verificada) {
      const badgeVerificada = document.createElement('span');
      badgeVerificada.className = 'badge-seal badge-seal-verified';
      badgeVerificada.setAttribute('role', 'status');
      badgeVerificada.innerHTML = '<span class="seal-icon" aria-hidden="true">🛡️✓</span> Resposta oficial verificada';
      badgesWrap.appendChild(badgeVerificada);
    }

    // 2. Selo "Resolveu minha dúvida" (tom suave, ícone de check)
    if (resp.resolveu) {
      const badgeResolveu = document.createElement('span');
      badgeResolveu.className = 'badge-seal badge-seal-resolved';
      badgeResolveu.setAttribute('role', 'status');
      badgeResolveu.innerHTML = '<span class="seal-icon" aria-hidden="true">✓</span> Resolveu minha dúvida';
      badgesWrap.appendChild(badgeResolveu);
    }

    // 3. Selo de moderação "Oculta"
    if (resp.status === 'oculta' && ehModerador) {
      const badgeOculta = document.createElement('span');
      badgeOculta.className = 'badge-status status-oculta';
      badgeOculta.textContent = 'Oculta';
      badgesWrap.appendChild(badgeOculta);
    }

    header.appendChild(badgesWrap);
    card.appendChild(header);

    // Corpo da Resposta (Texto)
    const bodyP = document.createElement('p');
    bodyP.className = 'response-body';
    bodyP.id = `texto-corpo-${resp.id}`;
    bodyP.textContent = resp.texto;
    card.appendChild(bodyP);

    // Barra de Ações da Resposta
    const actionsBar = document.createElement('div');
    actionsBar.className = 'response-actions-bar';

    // Ações do Autor da Resposta: "Editar" e "Excluir" (somente o autor do item)
    const ehAutorResposta = ehMesmoAutor(usuario, resp.autor);
    const podeEditarExcluir = !ehVisitante && ehAutorResposta;

    const authorActionsGroup = document.createElement('div');
    authorActionsGroup.className = 'response-author-actions';

    if (podeEditarExcluir) {
      // Formulário Inline de Edição da Resposta (Criado apenas quando autorizado, começa hidden)
      const editFormWrap = document.createElement('div');
      editFormWrap.className = 'inline-edit-box';
      editFormWrap.id = `edit-form-wrap-${resp.id}`;
      editFormWrap.hidden = true;

      const editForm = document.createElement('form');
      editForm.noValidate = true;

      const editFormGroup = document.createElement('div');
      editFormGroup.className = 'form-group';

      const editLabel = document.createElement('label');
      editLabel.htmlFor = `edit-input-${resp.id}`;
      editLabel.textContent = `Editar resposta de ${resp.autor.nome}:`;

      const editTextarea = document.createElement('textarea');
      editTextarea.id = `edit-input-${resp.id}`;
      editTextarea.rows = 4;
      editTextarea.maxLength = 2000;
      editTextarea.required = true;
      editTextarea.value = resp.texto;

      const editCounter = document.createElement('div');
      editCounter.className = 'char-counter';
      const editCountSpan = document.createElement('span');
      editCountSpan.textContent = String(resp.texto.length);
      editCounter.appendChild(editCountSpan);
      editCounter.appendChild(document.createTextNode(' / 2000 caracteres'));

      editTextarea.addEventListener('input', () => {
        editCountSpan.textContent = String(editTextarea.value.length);
      });

      editFormGroup.appendChild(editLabel);
      editFormGroup.appendChild(editTextarea);
      editFormGroup.appendChild(editCounter);

      const editErrorBox = document.createElement('div');
      editErrorBox.className = 'form-error';
      editErrorBox.hidden = true;
      editErrorBox.setAttribute('role', 'alert');
      editErrorBox.setAttribute('aria-live', 'polite');

      const editActions = document.createElement('div');
      editActions.className = 'form-actions';

      const btnSalvarEdicao = document.createElement('button');
      btnSalvarEdicao.type = 'submit';
      btnSalvarEdicao.className = 'btn-submit';
      btnSalvarEdicao.textContent = 'Salvar';

      const btnCancelarEdicao = document.createElement('button');
      btnCancelarEdicao.type = 'button';
      btnCancelarEdicao.className = 'btn-cancel';
      btnCancelarEdicao.textContent = 'Cancelar';

      btnCancelarEdicao.addEventListener('click', () => {
        editFormWrap.hidden = true;
        bodyP.hidden = false;
        btnEditarResp?.focus();
      });

      editActions.appendChild(btnSalvarEdicao);
      editActions.appendChild(btnCancelarEdicao);

      editForm.appendChild(editFormGroup);
      editForm.appendChild(editErrorBox);
      editForm.appendChild(editActions);
      editFormWrap.appendChild(editForm);

      editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const novoTexto = editTextarea.value.trim();
        if (!novoTexto) {
          editErrorBox.hidden = false;
          editErrorBox.textContent = 'O texto da resposta não pode ficar vazio.';
          return;
        }
        try {
          btnSalvarEdicao.disabled = true;
          await api.editarResposta(resp.id, novoTexto);
          bodyP.textContent = novoTexto;
          editFormWrap.hidden = true;
          bodyP.hidden = false;
          anunciar(`Resposta de ${resp.autor.nome} atualizada.`);
          await carregarPerguntaERespostas();
        } catch (err) {
          editErrorBox.hidden = false;
          editErrorBox.textContent = err.message || 'Erro ao editar a resposta.';
        } finally {
          btnSalvarEdicao.disabled = false;
        }
      });

      // Anexa o formulário logo após o corpo da resposta
      card.appendChild(editFormWrap);

      // Botão Editar
      const btnEditarResp = document.createElement('button');
      btnEditarResp.type = 'button';
      btnEditarResp.className = 'btn-reply-action';
      btnEditarResp.textContent = '✏️ Editar';
      btnEditarResp.setAttribute('aria-label', `Editar resposta de ${resp.autor.nome}`);
      btnEditarResp.addEventListener('click', () => {
        const estaAberto = !editFormWrap.hidden;
        if (estaAberto) {
          editFormWrap.hidden = true;
          bodyP.hidden = false;
        } else {
          editFormWrap.hidden = false;
          bodyP.hidden = true;
          editTextarea.value = resp.texto;
          editCountSpan.textContent = String(resp.texto.length);
          editErrorBox.hidden = true;
          editTextarea.focus();
        }
      });
      authorActionsGroup.appendChild(btnEditarResp);

      // Botão Excluir (com confirmação prévia)
      const btnExcluirResp = document.createElement('button');
      btnExcluirResp.type = 'button';
      btnExcluirResp.className = 'btn-reply-action btn-delete';
      btnExcluirResp.textContent = '🗑️ Excluir';
      btnExcluirResp.setAttribute('aria-label', `Excluir resposta de ${resp.autor.nome}`);
      btnExcluirResp.addEventListener('click', async () => {
        const confirmacao = window.confirm(
          `Deseja realmente excluir esta resposta de ${resp.autor.nome}?\n\nEsta ação removerá a resposta permanentemente.`
        );
        if (!confirmacao) return;

        try {
          await api.excluirResposta(resp.id);
          anunciar('Resposta excluída com sucesso.');
          await carregarPerguntaERespostas();
        } catch (err) {
          alert(err.message || 'Erro ao excluir resposta.');
        }
      });
      authorActionsGroup.appendChild(btnExcluirResp);
    }

    // Botão Denunciar resposta: só Usuário e Moderador, nunca o próprio autor
    const podeDenunciarResp = !ehVisitante && !ehAutorResposta;
    if (podeDenunciarResp) {
      const jaReportou = idsDenunciados && idsDenunciados.has(`resposta:${resp.id}`);
      const btnDenunciarResp = document.createElement('button');
      btnDenunciarResp.type = 'button';
      btnDenunciarResp.className = 'btn-report' + (jaReportou ? ' is-reported' : '');
      btnDenunciarResp.textContent = jaReportou ? '🚩 Denunciado' : '🚩 Denunciar';
      btnDenunciarResp.disabled = !!jaReportou;
      btnDenunciarResp.setAttribute('aria-label', jaReportou ? `Você já denunciou a resposta de ${resp.autor.nome}` : `Denunciar a resposta de ${resp.autor.nome}`);

      const reportBoxWrap = document.createElement('div');
      reportBoxWrap.className = 'report-form-container';
      reportBoxWrap.hidden = true;

      btnDenunciarResp.addEventListener('click', () => {
        const abrindo = reportBoxWrap.hidden;
        if (abrindo) {
          reportBoxWrap.hidden = false;
          reportBoxWrap.innerHTML = '';
          const formBox = criarBoxFormularioDenuncia({
            tipo: 'resposta',
            itemId: resp.id,
            onSuccess: () => {
              if (idsDenunciados) idsDenunciados.add(`resposta:${resp.id}`);
              btnDenunciarResp.textContent = '🚩 Denunciado';
              btnDenunciarResp.disabled = true;
              btnDenunciarResp.classList.add('is-reported');
              reportBoxWrap.hidden = true;
              reportBoxWrap.innerHTML = '';
              if (window.atualizarMenuModeracao) window.atualizarMenuModeracao();
            },
            onCancel: () => {
              reportBoxWrap.hidden = true;
              reportBoxWrap.innerHTML = '';
              btnDenunciarResp.focus();
            }
          });
          reportBoxWrap.appendChild(formBox);
        } else {
          reportBoxWrap.hidden = true;
          reportBoxWrap.innerHTML = '';
        }
      });

      authorActionsGroup.appendChild(btnDenunciarResp);
      card.appendChild(reportBoxWrap);
    }

    // Ações de moderação para moderador (Ocultar / Mostrar resposta)
    if (ehModerador) {
      const btnModResp = document.createElement('button');
      btnModResp.type = 'button';
      btnModResp.className = 'btn-reply-action';
      const estaOculta = resp.status === 'oculta';
      btnModResp.textContent = estaOculta ? '👁️ Mostrar' : '🚫 Ocultar';
      btnModResp.setAttribute('aria-label', estaOculta ? `Tornar visível resposta de ${resp.autor.nome}` : `Ocultar resposta de ${resp.autor.nome}`);
      btnModResp.addEventListener('click', async () => {
        const acao = estaOculta ? 'mostrar' : 'ocultar';
        let motivo = '';
        if (acao === 'ocultar') {
          const respPrompt = window.prompt(
            'Motivo da ocultação desta resposta:',
            'Conteúdo em desacordo com as diretrizes do fórum'
          );
          if (respPrompt === null) return;
          motivo = respPrompt.trim() || 'Ocultado pela moderação';
        }
        await api.moderarItem('resposta', resp.id, acao, motivo);
        anunciar(acao === 'mostrar' ? 'Resposta tornada pública.' : 'Resposta ocultada.');
        await carregarPerguntaERespostas();
      });
      authorActionsGroup.appendChild(btnModResp);
    }

    actionsBar.appendChild(authorActionsGroup);

    // Grupo de Ações de Selos ("Resolveu minha dúvida" e "Resposta oficial verificada")
    const podeMarcarResolveu = ehAutorPergunta && !ehVisitante;
    const podeMarcarVerificada = ehModerador;

    if (podeMarcarResolveu || podeMarcarVerificada) {
      const sealsGroup = document.createElement('div');
      sealsGroup.className = 'response-seals-actions';

      // 1. Selo "Resolveu minha dúvida" - SÓ O AUTOR DA PERGUNTA
      if (podeMarcarResolveu) {
        const btnResolveu = document.createElement('button');
        btnResolveu.type = 'button';
        btnResolveu.className = 'btn-seal-action btn-seal-resolved' + (resp.resolveu ? ' is-active' : '');
        btnResolveu.setAttribute('aria-pressed', resp.resolveu ? 'true' : 'false');
        btnResolveu.textContent = resp.resolveu ? '✓ Resolveu minha dúvida' : '✓ Marcar como resolvida';
        btnResolveu.title = resp.resolveu
          ? 'Clique para desmarcar que esta resposta resolveu sua dúvida'
          : 'Marcar que esta resposta resolveu sua dúvida';
        btnResolveu.setAttribute(
          'aria-label',
          resp.resolveu
            ? `Remover selo de dúvida resolvida da resposta de ${resp.autor.nome}`
            : `Marcar resposta de ${resp.autor.nome} como a que resolveu sua dúvida`
        );

        btnResolveu.addEventListener('click', async () => {
          try {
            btnResolveu.disabled = true;
            const res = await api.marcarResolveu(resp.id);
            anunciar(res.resolveu ? 'Resposta marcada como resolvida!' : 'Marcação de dúvida resolvida removida.');
            await carregarPerguntaERespostas();
          } catch (err) {
            alert(err.message || 'Erro ao alterar selo.');
            btnResolveu.disabled = false;
          }
        });

        sealsGroup.appendChild(btnResolveu);
      }

      // 2. Selo "Resposta oficial verificada" - SÓ O MODERADOR
      if (podeMarcarVerificada) {
        const btnVerificada = document.createElement('button');
        btnVerificada.type = 'button';
        btnVerificada.className = 'btn-seal-action btn-seal-verified' + (resp.verificada ? ' is-active' : '');
        btnVerificada.setAttribute('aria-pressed', resp.verificada ? 'true' : 'false');
        btnVerificada.textContent = resp.verificada ? '🛡️ Resposta verificada' : '🛡️ Verificar como oficial';
        btnVerificada.title = resp.verificada
          ? 'Clique para desmarcar como resposta oficial verificada'
          : 'Marcar como resposta oficial verificada';
        btnVerificada.setAttribute(
          'aria-label',
          resp.verificada
            ? `Remover verificação oficial da resposta de ${resp.autor.nome}`
            : `Marcar resposta de ${resp.autor.nome} como oficial verificada`
        );

        btnVerificada.addEventListener('click', async () => {
          try {
            btnVerificada.disabled = true;
            const res = await api.marcarVerificada(resp.id);
            anunciar(res.verificada ? 'Resposta marcada como oficial verificada!' : 'Verificação oficial removida.');
            await carregarPerguntaERespostas();
          } catch (err) {
            alert(err.message || 'Erro ao alterar selo.');
            btnVerificada.disabled = false;
          }
        });

        sealsGroup.appendChild(btnVerificada);
      }

      actionsBar.appendChild(sealsGroup);
    }

    card.appendChild(actionsBar);

    return card;
  }

  /* ==========================================================================
     FORMULÁRIO "SUA RESPOSTA"
     ========================================================================== */

  function renderizarFormularioResposta() {
    if (usuario.papel === 'visitante') {
      if (authNoticeBox) authNoticeBox.hidden = false;
      if (formNovaRespostaWrapper) formNovaRespostaWrapper.style.display = 'none';
    } else {
      if (authNoticeBox) authNoticeBox.hidden = true;
      if (formNovaRespostaWrapper) formNovaRespostaWrapper.style.display = 'flex';

      if (labelNovaResposta) {
        labelNovaResposta.textContent = '';
        const strongEl = document.createElement('strong');
        strongEl.textContent = `${usuario.nome} (${usuario.orgao})`;
        labelNovaResposta.appendChild(document.createTextNode('Sua resposta como '));
        labelNovaResposta.appendChild(strongEl);
        const reqSpan = document.createElement('span');
        reqSpan.className = 'req';
        reqSpan.setAttribute('aria-hidden', 'true');
        reqSpan.textContent = ' *';
        labelNovaResposta.appendChild(reqSpan);
      }
    }
  }

  // Contador de caracteres do formulário de resposta
  if (textoNovaResposta && novaRespostaCharCount) {
    textoNovaResposta.addEventListener('input', () => {
      novaRespostaCharCount.textContent = String(textoNovaResposta.value.length);
    });
  }

  // Envio de nova resposta
  if (formNovaResposta) {
    formNovaResposta.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!perguntaAtual) return;

      if (erroNovaResposta) {
        erroNovaResposta.hidden = true;
        erroNovaResposta.textContent = '';
      }

      const texto = textoNovaResposta ? textoNovaResposta.value.trim() : '';
      if (!texto) {
        if (erroNovaResposta) {
          erroNovaResposta.hidden = false;
          erroNovaResposta.textContent = 'Por favor, escreva a sua resposta antes de publicar.';
        }
        textoNovaResposta?.focus();
        return;
      }

      if (texto.length > 2000) {
        if (erroNovaResposta) {
          erroNovaResposta.hidden = false;
          erroNovaResposta.textContent = 'A resposta não pode ultrapassar 2000 caracteres.';
        }
        textoNovaResposta?.focus();
        return;
      }

      try {
        if (btnSubmitResposta) {
          btnSubmitResposta.disabled = true;
          btnSubmitResposta.textContent = 'Publicando...';
        }

        await api.criarResposta(perguntaAtual.id, texto);

        if (textoNovaResposta) textoNovaResposta.value = '';
        if (novaRespostaCharCount) novaRespostaCharCount.textContent = '0';

        await carregarPerguntaERespostas();
        anunciar('Resposta publicada com sucesso!');

        // Rola suavemente até a seção de respostas
        const secaoRespostas = document.getElementById('secaoRespostas');
        if (secaoRespostas) {
          secaoRespostas.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      } catch (err) {
        if (erroNovaResposta) {
          erroNovaResposta.hidden = false;
          erroNovaResposta.textContent = err.message || 'Erro ao publicar resposta. Tente novamente.';
        }
      } finally {
        if (btnSubmitResposta) {
          btnSubmitResposta.disabled = false;
          btnSubmitResposta.textContent = 'Publicar Resposta';
        }
      }
    });
  }

  /* ==========================================================================
     INICIALIZAÇÃO DA PÁGINA
     ========================================================================== */

  renderizarPerfilAtivo();
  await carregarPerguntaERespostas();
});
