/**
 * API do Fórum SEI Bahia (Camada de Dados)
 * Protótipo de Demonstração - Etapa 1
 * 
 * REGRA: Este é o ÚNICO arquivo do sistema que acessa o localStorage.
 * Todas as funções são assíncronas (retornando Promise) para permitir
 * substituição futura por chamadas fetch/HTTP sem alterar as telas.
 */

(function (global) {
  'use strict';

  // Configuração e Chaves do Armazenamento com prefixo obrigatório
  const STORAGE_PREFIX = 'seiforum:';
  const SCHEMA_VERSION = '4.0';

  const KEYS = {
    SCHEMA_VERSION: `${STORAGE_PREFIX}schema_version`,
    PERGUNTAS: `${STORAGE_PREFIX}perguntas`,
    RESPOSTAS: `${STORAGE_PREFIX}respostas`,
    DENUNCIAS: `${STORAGE_PREFIX}denuncias`,
    REGISTRO_ACOES: `${STORAGE_PREFIX}registro_acoes`,
    USUARIO_ATUAL: `${STORAGE_PREFIX}usuario_atual`
  };

  // Perfis Simulados
  const PERFIS = {
    visitante: {
      id: 'visitante',
      nome: 'Visitante',
      papel: 'visitante',
      orgao: 'Acesso público sem login'
    },
    usuario: {
      id: 'usuario',
      nome: 'Maria Souza',
      papel: 'usuario',
      orgao: 'Secretaria de Educação'
    },
    moderador: {
      id: 'moderador',
      nome: 'João Lima',
      papel: 'moderador',
      orgao: 'Secretaria de Administração'
    }
  };

  const CATEGORIAS_VALIDAS = [
    'Acesso',
    'Processos',
    'Documentos',
    'Blocos',
    'Busca',
    'Usuários externos'
  ];

  // Helper para simular pequena latência assíncrona (comportamento de Promise)
  function delay(ms = 20) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Normalização de texto: remove acentos e converte para minúsculas
  function normalizar(texto) {
    if (!texto) return '';
    return texto
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  // Verifica se o usuário atual é o autor do item (pergunta ou resposta)
  function ehMesmoAutor(usuario, autorItem) {
    if (!usuario || !autorItem) return false;
    if (usuario.id && autorItem.id && usuario.id === autorItem.id) return true;
    if (usuario.nome && autorItem.nome && usuario.nome.trim().toLowerCase() === autorItem.nome.trim().toLowerCase()) return true;
    return false;
  }

  // Gera dados iniciais de demonstração (fictícios)
  function obterDadosIniciais() {
    const agora = Date.now();
    const UMA_HORA = 3600 * 1000;
    const UM_DIA = 24 * UMA_HORA;

    const perguntas = [
      {
        id: 'p-1',
        titulo: 'Como assinar documento em lote utilizando bloco de assinaturas?',
        texto: 'Preciso disponibilizar vários pareceres para assinatura simultânea do diretor de departamento. Qual o procedimento correto para incluir os documentos no bloco e liberá-lo para a outra unidade sem perder o controle do processo? [Dado fictício para demonstração]',
        categoria: 'Blocos',
        autor: {
          nome: 'Maria Souza',
          papel: 'usuario',
          orgao: 'Secretaria de Educação'
        },
        data: new Date(agora - 2 * UMA_HORA).toISOString(),
        status: 'respondida',
        fixada: true,
        respostasCount: 1
      },
      {
        id: 'p-2',
        titulo: 'Qual a diferença prática entre anexar processo e relacionar processos?',
        texto: 'Estou com dois expedientes administrativos que tratam do mesmo servidor. Em que situações devo usar a ferramenta Anexar Processo e quando devo apenas Relacionar no SEI Bahia? [Dado fictício para demonstração]',
        categoria: 'Processos',
        autor: {
          nome: 'Carlos Mendes',
          papel: 'usuario',
          orgao: 'Secretaria de Saúde'
        },
        data: new Date(agora - 1 * UM_DIA).toISOString(),
        status: 'respondida',
        fixada: false,
        respostasCount: 2
      },
      {
        id: 'p-3',
        titulo: 'Como reabrir um processo que já foi concluído na minha unidade?',
        texto: 'Concluí um processo por engano antes de inserir o despacho final com o parecer financeiro. Como faço para reabrir a tramitação na unidade sem solicitar suporte técnico? [Dado fictício para demonstração]',
        categoria: 'Processos',
        autor: {
          nome: 'Ana Ribeiro',
          papel: 'usuario',
          orgao: 'Secretaria da Fazenda'
        },
        data: new Date(agora - 2 * UM_DIA).toISOString(),
        status: 'respondida',
        fixada: false,
        respostasCount: 1
      },
      {
        id: 'p-4',
        titulo: 'Passo a passo para liberar acesso externo a cidadão para assinatura de convênio',
        texto: 'Um representante de cooperativa municipal precisa assinar eletronicamente um termo de parceria. Como liberar o acesso do usuário externo e como ele visualiza o documento para assinatura? [Dado fictício para demonstração]',
        categoria: 'Usuários externos',
        autor: {
          nome: 'Maria Souza',
          papel: 'usuario',
          orgao: 'Secretaria de Educação'
        },
        data: new Date(agora - 3 * UM_DIA).toISOString(),
        status: 'aberta',
        fixada: false,
        respostasCount: 1
      },
      {
        id: 'p-5',
        titulo: 'Qual certificado digital é aceito para assinatura de documentos com validade legal?',
        texto: 'Dúvida sobre uso de certificado em token físico ICP-Brasil vs login com senha funcional e GOV.BR no módulo de assinatura eletrônica do SEI Bahia. [Dado fictício para demonstração]',
        categoria: 'Documentos',
        autor: {
          nome: 'Roberto Alves',
          papel: 'usuario',
          orgao: 'Gabinete do Prefeito'
        },
        data: new Date(agora - 4 * UM_DIA).toISOString(),
        status: 'oculta',
        motivoOcultacao: 'Divulgação de procedimento interno não padronizado',
        ocultadoPor: {
          id: 'moderador',
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        ocultadoEm: new Date(agora - 3 * UM_DIA).toISOString(),
        fixada: false,
        respostasCount: 1
      },
      {
        id: 'p-6',
        titulo: 'O que fazer quando o OCR não reconhece texto em PDF digitalizado inserido no processo?',
        texto: 'Digitalizei uma folha de ponto antiga e subi no SEI como documento externo, mas a busca textual não encontra os termos contidos no arquivo. Como corrigir isso? [Dado fictício para demonstração]',
        categoria: 'Busca',
        autor: {
          nome: 'Fernanda Lima',
          papel: 'usuario',
          orgao: 'Secretaria de Finanças'
        },
        data: new Date(agora - 5 * UM_DIA).toISOString(),
        status: 'respondida',
        fixada: false,
        respostasCount: 1
      }
    ];

    const respostas = [
      {
        id: 'r-1',
        perguntaId: 'p-1',
        texto: 'Para fazer isso, acesse o menu "Blocos de Assinatura", crie um novo bloco indicando a unidade de destino, selecione os documentos desejados na árvore do processo e clique no ícone "Incluir em Bloco". Lembre-se de clicar em "Disponibilizar Bloco" para que a outra unidade consiga visualizá-lo e assinar.',
        autor: {
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 1 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: true,
        verificada: true
      },
      {
        id: 'r-2',
        perguntaId: 'p-2',
        texto: 'A anexação é definitiva e unifica os processos: o processo acessório passa a tramitar dentro do principal, e a ação só pode ser desfeita pelo administrador. Já o relacionamento é apenas um vínculo de referência rápida para consulta mútua, mantendo a tramitação independente de cada processo.',
        autor: {
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 20 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: false,
        verificada: true
      },
      {
        id: 'r-3',
        perguntaId: 'p-2',
        texto: 'Excelente explicação! Recomendo consultar também o Capítulo 4 da Apostila oficial (página 38), que traz um quadro comparativo detalhado.',
        autor: {
          nome: 'Maria Souza',
          papel: 'usuario',
          orgao: 'Secretaria de Educação'
        },
        data: new Date(agora - 18 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: false,
        verificada: false
      },
      {
        id: 'r-4',
        perguntaId: 'p-3',
        texto: 'Basta localizar o processo pela barra de busca do SEI ou clicar em "Ver Processos Concluídos nesta Unidade". Ao abrir a árvore do processo, clique no ícone "Reabrir Processo" na barra superior (ícone de pasta aberta com seta amarela). O processo voltará imediatamente para a lista de processos gerados.',
        autor: {
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 40 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: true,
        verificada: false
      },
      {
        id: 'r-5',
        perguntaId: 'p-4',
        texto: 'Primeiro o cidadão precisa ter o cadastro prévio aprovado no Portal SEI Bahia. Em seguida, na árvore do processo, clique no ícone "Gerenciar Disponibilizações de Acesso Externo", selecione o e-mail cadastrado dele, marque o documento e defina o prazo de validade.',
        autor: {
          nome: 'Carlos Mendes',
          papel: 'usuario',
          orgao: 'Secretaria de Saúde'
        },
        data: new Date(agora - 68 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: false,
        verificada: false
      },
      {
        id: 'r-6',
        perguntaId: 'p-5',
        texto: 'O SEI Bahia aceita tanto a assinatura eletrônica com login e senha funcional (assinatura cadastrada), quanto certificados padrão ICP-Brasil (A1 ou A3 em token/cartão) e contas GOV.BR nos níveis Prata ou Ouro.',
        autor: {
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 90 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: false,
        verificada: false
      },
      {
        id: 'r-7',
        perguntaId: 'p-6',
        texto: 'Ao anexar PDF escaneado, certifique-se de que o scanner gerou PDF pesquisável (com camada OCR ativa). Se o PDF for imagem pura, o SEI não conseguirá indexar o conteúdo. Recomenda-se rodar o OCR antes de fazer o upload ou descrever detalhadamente o campo "Nome na Árvore".',
        autor: {
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 115 * UMA_HORA).toISOString(),
        status: 'visivel',
        resolveu: false,
        verificada: true
      }
    ];

    const denuncias = [
      {
        id: 'den-1',
        tipo: 'pergunta',
        itemId: 'p-4',
        motivo: 'fora_do_tema',
        detalhe: '',
        denunciante: {
          id: 'carlos',
          nome: 'Carlos Mendes',
          papel: 'usuario',
          orgao: 'Secretaria da Fazenda'
        },
        data: new Date(agora - 10 * UMA_HORA).toISOString(),
        status: 'pendente'
      },
      {
        id: 'den-2',
        tipo: 'resposta',
        itemId: 'r-3',
        motivo: 'spam',
        detalhe: '',
        denunciante: {
          id: 'ana',
          nome: 'Ana Ribeiro',
          papel: 'usuario',
          orgao: 'Secretaria de Administração'
        },
        data: new Date(agora - 6 * UMA_HORA).toISOString(),
        status: 'pendente'
      },
      {
        id: 'den-3',
        tipo: 'pergunta',
        itemId: 'p-2',
        motivo: 'outro',
        detalhe: 'Verificar possível duplicidade com expediente de outra unidade.',
        denunciante: {
          id: 'usuario',
          nome: 'Maria Souza',
          papel: 'usuario',
          orgao: 'Secretaria de Educação'
        },
        data: new Date(agora - 2 * UMA_HORA).toISOString(),
        status: 'pendente'
      }
    ];

    const registroAcoes = [
      {
        id: 'act-1',
        moderador: {
          id: 'moderador',
          nome: 'João Lima',
          papel: 'moderador',
          orgao: 'Secretaria de Administração'
        },
        tipo: 'pergunta',
        itemId: 'p-5',
        acao: 'ocultar',
        motivo: 'Divulgação de procedimento interno não padronizado',
        data: new Date(agora - 3 * UM_DIA).toISOString()
      }
    ];

    return { perguntas, respostas, denuncias, registroAcoes };
  }

  // Inicialização e Migração com controle de versão no localStorage
  function garantirInicializacao() {
    const versao = localStorage.getItem(KEYS.SCHEMA_VERSION);
    const perguntasRaw = localStorage.getItem(KEYS.PERGUNTAS);
    const respostasRaw = localStorage.getItem(KEYS.RESPOSTAS);
    const denunciasRaw = localStorage.getItem(KEYS.DENUNCIAS);
    const registrosRaw = localStorage.getItem(KEYS.REGISTRO_ACOES);

    const dadosIniciais = obterDadosIniciais();

    // Se não há dados salvos, inicializa com os dados iniciais
    if (!perguntasRaw || !respostasRaw) {
      localStorage.setItem(KEYS.SCHEMA_VERSION, SCHEMA_VERSION);
      localStorage.setItem(KEYS.PERGUNTAS, JSON.stringify(dadosIniciais.perguntas));
      localStorage.setItem(KEYS.RESPOSTAS, JSON.stringify(dadosIniciais.respostas));
      localStorage.setItem(KEYS.DENUNCIAS, JSON.stringify(dadosIniciais.denuncias));
      localStorage.setItem(KEYS.REGISTRO_ACOES, JSON.stringify(dadosIniciais.registroAcoes));
    } else if (versao !== SCHEMA_VERSION) {
      // MIGRAÇÃO: Preserva todos os dados existentes
      try {
        const perguntas = JSON.parse(perguntasRaw);
        const respostas = JSON.parse(respostasRaw);

        respostas.forEach(r => {
          if (r.aceita) {
            r.verificada = true;
            r.resolveu = r.resolveu === true;
          } else {
            r.verificada = r.verificada === true;
            r.resolveu = r.resolveu === true;
          }
          delete r.aceita;
        });

        perguntas.forEach(p => {
          delete p.respostaAceitaId;
          const respostasDesta = respostas.filter(r => r.perguntaId === p.id && r.status !== 'oculta');
          const temSelo = respostasDesta.some(r => r.resolveu || r.verificada);
          if (p.status !== 'oculta') {
            p.status = temSelo ? 'respondida' : 'aberta';
          }
          if (p.status === 'oculta' && !p.motivoOcultacao) {
            p.motivoOcultacao = 'Divulgação de procedimento interno não padronizado';
            p.ocultadoPor = {
              id: 'moderador',
              nome: 'João Lima',
              papel: 'moderador',
              orgao: 'Secretaria de Administração'
            };
            p.ocultadoEm = p.ocultadoEm || new Date().toISOString();
          }
        });

        localStorage.setItem(KEYS.PERGUNTAS, JSON.stringify(perguntas));
        localStorage.setItem(KEYS.RESPOSTAS, JSON.stringify(respostas));

        if (!denunciasRaw) {
          localStorage.setItem(KEYS.DENUNCIAS, JSON.stringify(dadosIniciais.denuncias));
        }
        if (!registrosRaw) {
          localStorage.setItem(KEYS.REGISTRO_ACOES, JSON.stringify(dadosIniciais.registroAcoes));
        }

        localStorage.setItem(KEYS.SCHEMA_VERSION, SCHEMA_VERSION);
      } catch (err) {
        console.error('Erro durante a migração do schema:', err);
      }
    } else {
      if (!denunciasRaw) {
        localStorage.setItem(KEYS.DENUNCIAS, JSON.stringify(dadosIniciais.denuncias));
      }
      if (!registrosRaw) {
        localStorage.setItem(KEYS.REGISTRO_ACOES, JSON.stringify(dadosIniciais.registroAcoes));
      }
    }

    if (!localStorage.getItem(KEYS.USUARIO_ATUAL)) {
      localStorage.setItem(KEYS.USUARIO_ATUAL, 'visitante');
    }
  }

  // Leitura segura do localStorage
  function lerPerguntasRaw() {
    garantirInicializacao();
    try {
      const raw = localStorage.getItem(KEYS.PERGUNTAS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler perguntas do storage:', e);
      return [];
    }
  }

  function salvarPerguntasRaw(perguntas) {
    localStorage.setItem(KEYS.PERGUNTAS, JSON.stringify(perguntas));
  }

  function lerRespostasRaw() {
    garantirInicializacao();
    try {
      const raw = localStorage.getItem(KEYS.RESPOSTAS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler respostas do storage:', e);
      return [];
    }
  }

  function salvarRespostasRaw(respostas) {
    localStorage.setItem(KEYS.RESPOSTAS, JSON.stringify(respostas));
  }

  function lerDenunciasRaw() {
    garantirInicializacao();
    try {
      const raw = localStorage.getItem(KEYS.DENUNCIAS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler denúncias do storage:', e);
      return [];
    }
  }

  function salvarDenunciasRaw(denuncias) {
    localStorage.setItem(KEYS.DENUNCIAS, JSON.stringify(denuncias));
  }

  function lerRegistroAcoesRaw() {
    garantirInicializacao();
    try {
      const raw = localStorage.getItem(KEYS.REGISTRO_ACOES);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler registro de ações do storage:', e);
      return [];
    }
  }

  function salvarRegistroAcoesRaw(registros) {
    localStorage.setItem(KEYS.REGISTRO_ACOES, JSON.stringify(registros));
  }

  /* ==========================================================================
     API PÚBLICA (TODAS ASSÍNCRONAS / PROMISE)
     ========================================================================== */

  /**
   * Retorna o perfil do usuário ativo atual.
   * @returns {Promise<{id: string, nome: string, papel: string, orgao: string}>}
   */
  async function usuarioAtual() {
    await delay();
    garantirInicializacao();
    const idPerfil = localStorage.getItem(KEYS.USUARIO_ATUAL) || 'visitante';
    const perfil = PERFIS[idPerfil] || PERFIS.visitante;
    return { ...perfil };
  }

  /**
   * Altera o perfil do usuário ativo ('visitante', 'usuario', 'moderador').
   * @param {string|object} perfil 
   * @returns {Promise<{id: string, nome: string, papel: string, orgao: string}>}
   */
  async function entrar(perfil) {
    await delay();
    garantirInicializacao();
    let idPerfil = 'visitante';

    if (typeof perfil === 'string') {
      idPerfil = perfil.toLowerCase().trim();
    } else if (perfil && (perfil.id || perfil.papel)) {
      idPerfil = (perfil.id || perfil.papel).toLowerCase().trim();
    }

    if (!PERFIS[idPerfil]) {
      idPerfil = 'visitante';
    }

    localStorage.setItem(KEYS.USUARIO_ATUAL, idPerfil);
    return { ...PERFIS[idPerfil] };
  }

  /**
   * Encerra a sessão ativa (retorna para o papel de Visitante).
   * @returns {Promise<{id: string, nome: string, papel: string, orgao: string}>}
   */
  async function sair() {
    return entrar('visitante');
  }

  /**
   * Reseta os dados no localStorage para o estado inicial de demonstração.
   * @returns {Promise<{sucesso: boolean, mensagem: string}>}
   */
  async function resetarDados() {
    await delay();
    const dadosIniciais = obterDadosIniciais();
    localStorage.setItem(KEYS.SCHEMA_VERSION, SCHEMA_VERSION);
    localStorage.setItem(KEYS.PERGUNTAS, JSON.stringify(dadosIniciais.perguntas));
    localStorage.setItem(KEYS.RESPOSTAS, JSON.stringify(dadosIniciais.respostas));
    localStorage.setItem(KEYS.DENUNCIAS, JSON.stringify(dadosIniciais.denuncias));
    localStorage.setItem(KEYS.REGISTRO_ACOES, JSON.stringify(dadosIniciais.registroAcoes));
    return {
      sucesso: true,
      mensagem: 'Dados de demonstração redefinidos com sucesso.'
    };
  }

  /**
   * Lista perguntas com suporte a busca em tempo real, status e categoria.
   * Regras:
   * - Perguntas fixadas vêm primeiro (ordenadas por data decrescente).
   * - Perguntas não fixadas são ordenadas por data decrescente (mais recente no topo).
   * - Perguntas com status 'oculta' SÓ aparecem para o moderador.
   * 
   * @param {Object} [filtros={}]
   * @param {string} [filtros.busca=''] Termo para busca em título e texto
   * @param {string} [filtros.status='todos'] Filtro de status ('todos', 'aberta', 'respondida', 'oculta')
   * @param {string} [filtros.categoria='Todos'] Filtro por categoria temática
   * @returns {Promise<Array>}
   */
  async function listarPerguntas({ busca = '', status = 'todos', categoria = 'Todos' } = {}) {
    await delay();
    const usuario = await usuarioAtual();
    const eModerador = usuario.papel === 'moderador';

    const todasPerguntas = lerPerguntasRaw();
    const todasRespostas = lerRespostasRaw();

    // Contagem atualizada de respostas por pergunta e identificação de perguntas com resposta verificada
    const contagemRespostas = {};
    const perguntasComVerificada = new Set();
    todasRespostas.forEach(r => {
      const ehAutorResp = ehMesmoAutor(usuario, r.autor);
      // Para usuários não moderadores (e que não sejam o autor), respostas ocultas não são contabilizadas nem qualificam como verificadas
      if (!eModerador && !ehAutorResp && r.status === 'oculta') return;
      contagemRespostas[r.perguntaId] = (contagemRespostas[r.perguntaId] || 0) + 1;
      if (r.verificada) {
        perguntasComVerificada.add(r.perguntaId);
      }
    });

    const buscaNorm = normalizar(busca.trim());
    const statusFiltro = (status || 'todos').toLowerCase().trim();
    const catFiltro = (categoria || 'Todos').trim();

    const filtradas = todasPerguntas.filter(item => {
      const ehAutorPergunta = ehMesmoAutor(usuario, item.autor);
      // Regra de privacidade: ocultas só para o moderador e para o próprio autor
      if (item.status === 'oculta' && !eModerador && !ehAutorPergunta) {
        return false;
      }

      // Filtro de status
      if (statusFiltro !== 'todos') {
        if (
          statusFiltro === 'verificada' ||
          statusFiltro === 'com-resposta-verificada' ||
          statusFiltro === 'com_resposta_verificada' ||
          statusFiltro === 'com resposta verificada'
        ) {
          if (!perguntasComVerificada.has(item.id)) {
            return false;
          }
        } else if (item.status !== statusFiltro) {
          return false;
        }
      }

      // Filtro de categoria
      if (catFiltro !== 'Todos' && item.categoria !== catFiltro) {
        return false;
      }

      // Filtro de busca textual (sem acento, case-insensitive)
      if (buscaNorm) {
        const tituloNorm = normalizar(item.titulo);
        const textoNorm = normalizar(item.texto);
        const autorNorm = normalizar(item.autor?.nome || '');
        const catNorm = normalizar(item.categoria || '');

        const encontrou =
          tituloNorm.includes(buscaNorm) ||
          textoNorm.includes(buscaNorm) ||
          autorNorm.includes(buscaNorm) ||
          catNorm.includes(buscaNorm);

        if (!encontrou) return false;
      }

      return true;
    });

    // Anexa a contagem de respostas atualizada e metadado de resposta verificada
    const comMetadados = filtradas.map(p => ({
      ...p,
      respostasCount: contagemRespostas[p.id] !== undefined ? contagemRespostas[p.id] : (p.respostasCount || 0),
      temVerificada: perguntasComVerificada.has(p.id)
    }));

    // Ordenação: fixadas primeiro; dentro de cada grupo, mais recentes primeiro
    comMetadados.sort((a, b) => {
      if (a.fixada && !b.fixada) return -1;
      if (!a.fixada && b.fixada) return 1;
      return new Date(b.data).getTime() - new Date(a.data).getTime();
    });

    return comMetadados;
  }

  /**
   * Obtém os detalhes de uma pergunta específica por ID.
   * @param {string} id 
   * @returns {Promise<Object|null>}
   */
  async function obterPergunta(id) {
    await delay();
    if (!id) return null;
    const usuario = await usuarioAtual();
    const eModerador = usuario.papel === 'moderador';

    const todas = lerPerguntasRaw();
    const pergunta = todas.find(p => p.id === id);

    if (!pergunta) return null;
    const ehAutorPergunta = ehMesmoAutor(usuario, pergunta.autor);
    if (pergunta.status === 'oculta' && !eModerador && !ehAutorPergunta) return null;

    return { ...pergunta };
  }

  /**
   * Cria uma nova pergunta no fórum.
   * Valida permissão do usuário, limites de caracteres e campos obrigatórios.
   * 
   * @param {Object} dados
   * @param {string} dados.titulo Até 120 caracteres
   * @param {string} dados.texto Até 2000 caracteres
   * @param {string} dados.categoria Categoria válida do SEI
   * @returns {Promise<Object>} Pergunta recém-criada
   */
  async function criarPergunta({ titulo, texto, categoria }) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para perguntar.');
    }

    const tit = (titulo || '').trim();
    const txt = (texto || '').trim();
    const cat = (categoria || '').trim();

    if (!tit) {
      throw new Error('O título da pergunta é obrigatório.');
    }
    if (tit.length > 120) {
      throw new Error('O título não pode ultrapassar 120 caracteres.');
    }

    if (!cat) {
      throw new Error('Selecione uma categoria para a pergunta.');
    }
    if (!CATEGORIAS_VALIDAS.includes(cat)) {
      throw new Error('Categoria selecionada é inválida.');
    }

    if (!txt) {
      throw new Error('O texto detalhado da pergunta é obrigatório.');
    }
    if (txt.length > 2000) {
      throw new Error('O texto da pergunta não pode ultrapassar 2000 caracteres.');
    }

    const nova = {
      id: 'p-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      titulo: tit,
      texto: txt,
      categoria: cat,
      autor: {
        id: usuario.id,
        nome: usuario.nome,
        papel: usuario.papel,
        orgao: usuario.orgao
      },
      data: new Date().toISOString(),
      status: 'aberta',
      fixada: false,
      respostasCount: 0
    };

    const perguntas = lerPerguntasRaw();
    perguntas.unshift(nova);
    salvarPerguntasRaw(perguntas);

    return { ...nova };
  }

  /**
   * Edita uma pergunta existente.
   * Regras de permissão: Usuário comum edita apenas a sua própria pergunta; moderador pode editar qualquer pergunta.
   * 
   * @param {string} id 
   * @param {Object} dados
   * @param {string} dados.titulo
   * @param {string} dados.texto
   * @param {string} dados.categoria
   * @returns {Promise<Object>} Pergunta atualizada
   */
  async function editarPergunta(id, { titulo, texto, categoria }) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para editar uma pergunta.');
    }

    if (!id) {
      throw new Error('ID da pergunta não informado.');
    }

    const perguntas = lerPerguntasRaw();
    const pergunta = perguntas.find(p => p.id === id);
    if (!pergunta) {
      throw new Error('Pergunta não encontrada.');
    }

    const ehModerador = usuario.papel === 'moderador';
    const ehAutorPergunta = ehMesmoAutor(usuario, pergunta.autor);

    if (!ehModerador && !ehAutorPergunta) {
      throw new Error('Você só tem permissão para editar a sua própria pergunta.');
    }

    const tit = (titulo || '').trim();
    const txt = (texto || '').trim();
    const cat = (categoria || '').trim();

    if (!tit) {
      throw new Error('O título da pergunta é obrigatório.');
    }
    if (tit.length > 120) {
      throw new Error('O título não pode ultrapassar 120 caracteres.');
    }

    if (!cat) {
      throw new Error('Selecione uma categoria para a pergunta.');
    }
    if (!CATEGORIAS_VALIDAS.includes(cat)) {
      throw new Error('Categoria selecionada é inválida.');
    }

    if (!txt) {
      throw new Error('O texto detalhado da pergunta é obrigatório.');
    }
    if (txt.length > 2000) {
      throw new Error('O texto da pergunta não pode ultrapassar 2000 caracteres.');
    }

    pergunta.titulo = tit;
    pergunta.categoria = cat;
    pergunta.texto = txt;
    pergunta.editadaEm = new Date().toISOString();

    salvarPerguntasRaw(perguntas);
    return { ...pergunta };
  }

  /**
   * Lista as respostas de uma pergunta.
   * @param {string} perguntaId 
   * @returns {Promise<Array>}
   */
  async function listarRespostas(perguntaId) {
    await delay();
    if (!perguntaId) return [];

    const usuario = await usuarioAtual();
    const eModerador = usuario.papel === 'moderador';

    const todasRespostas = lerRespostasRaw();
    const respostasDaPergunta = todasRespostas.filter(r => {
      if (r.perguntaId !== perguntaId) return false;
      const ehAutorResp = ehMesmoAutor(usuario, r.autor);
      if (r.status === 'oculta' && !eModerador && !ehAutorResp) return false;
      return true;
    });

    // Ordenação: verificada primeiro, depois resolveu, depois as demais por data cronológica
    respostasDaPergunta.sort((a, b) => {
      const rankA = a.verificada ? 1 : (a.resolveu ? 2 : 3);
      const rankB = b.verificada ? 1 : (b.resolveu ? 2 : 3);
      if (rankA !== rankB) {
        return rankA - rankB;
      }
      return new Date(a.data).getTime() - new Date(b.data).getTime();
    });
    return respostasDaPergunta;
  }

  /**
   * Cria uma nova resposta para uma pergunta.
   * @param {string} perguntaId 
   * @param {string} texto 
   * @returns {Promise<Object>}
   */
  async function criarResposta(perguntaId, texto) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para responder.');
    }

    if (!perguntaId) {
      throw new Error('ID da pergunta não fornecido.');
    }

    const txt = (texto || '').trim();
    if (!txt) {
      throw new Error('O texto da resposta não pode ficar vazio.');
    }
    if (txt.length > 2000) {
      throw new Error('A resposta não pode ultrapassar 2000 caracteres.');
    }

    const perguntas = lerPerguntasRaw();
    const perguntaIndex = perguntas.findIndex(p => p.id === perguntaId);
    if (perguntaIndex === -1) {
      throw new Error('Pergunta não encontrada para responder.');
    }

    const nova = {
      id: 'r-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      perguntaId,
      texto: txt,
      autor: {
        id: usuario.id,
        nome: usuario.nome,
        papel: usuario.papel,
        orgao: usuario.orgao
      },
      data: new Date().toISOString(),
      status: 'visivel',
      resolveu: false,
      verificada: false
    };

    const respostas = lerRespostasRaw();
    respostas.push(nova);
    salvarRespostasRaw(respostas);

    // Incrementa contagem de respostas da pergunta
    perguntas[perguntaIndex].respostasCount = (perguntas[perguntaIndex].respostasCount || 0) + 1;
    salvarPerguntasRaw(perguntas);

    return { ...nova };
  }

  /**
   * Edita o texto de uma resposta existente.
   * Regras de permissão: Usuário comum edita apenas a sua própria resposta; moderador pode editar qualquer resposta.
   * 
   * @param {string} respostaId 
   * @param {string} texto 
   * @returns {Promise<Object>} Resposta atualizada
   */
  async function editarResposta(respostaId, texto) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para editar uma resposta.');
    }

    if (!respostaId) {
      throw new Error('ID da resposta não informado.');
    }

    const txt = (texto || '').trim();
    if (!txt) {
      throw new Error('O texto da resposta não pode ficar vazio.');
    }
    if (txt.length > 2000) {
      throw new Error('A resposta não pode ultrapassar 2000 caracteres.');
    }

    const respostas = lerRespostasRaw();
    const resposta = respostas.find(r => r.id === respostaId);
    if (!resposta) {
      throw new Error('Resposta não encontrada.');
    }

    const ehModerador = usuario.papel === 'moderador';
    const ehAutorResposta = ehMesmoAutor(usuario, resposta.autor);

    if (!ehModerador && !ehAutorResposta) {
      throw new Error('Você só tem permissão para editar suas próprias respostas.');
    }

    resposta.texto = txt;
    resposta.editadaEm = new Date().toISOString();

    salvarRespostasRaw(respostas);
    return { ...resposta };
  }

  /**
   * Exclui uma resposta existente.
   * Regras de permissão: Usuário comum remove apenas a sua própria resposta; moderador pode excluir qualquer resposta.
   * 
   * @param {string} respostaId 
   * @returns {Promise<{sucesso: boolean, id: string}>}
   */
  async function excluirResposta(respostaId) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para excluir uma resposta.');
    }

    if (!respostaId) {
      throw new Error('ID da resposta não informado.');
    }

    const respostas = lerRespostasRaw();
    const index = respostas.findIndex(r => r.id === respostaId);
    if (index === -1) {
      throw new Error('Resposta não encontrada.');
    }

    const resposta = respostas[index];
    const ehModerador = usuario.papel === 'moderador';
    const ehAutorResposta = ehMesmoAutor(usuario, resposta.autor);

    if (!ehModerador && !ehAutorResposta) {
      throw new Error('Você só tem permissão para excluir suas próprias respostas.');
    }

    respostas.splice(index, 1);
    salvarRespostasRaw(respostas);

    const perguntas = lerPerguntasRaw();
    const pergunta = perguntas.find(p => p.id === resposta.perguntaId);

    if (pergunta) {
      pergunta.respostasCount = Math.max(0, (pergunta.respostasCount || 1) - 1);
      delete pergunta.respostaAceitaId;
      atualizarStatusPerguntaAposSelos(pergunta, respostas);
      salvarPerguntasRaw(perguntas);
    }

    return { sucesso: true, id: respostaId };
  }

  // Atualiza o status da pergunta baseado na existência de respostas com selos
  function atualizarStatusPerguntaAposSelos(pergunta, respostas) {
    if (!pergunta) return;
    const respostasDesta = respostas.filter(r => r.perguntaId === pergunta.id && r.status !== 'oculta');
    const temSelo = respostasDesta.some(r => r.resolveu || r.verificada);
    if (pergunta.status !== 'oculta') {
      pergunta.status = temSelo ? 'respondida' : 'aberta';
    }
  }

  /**
   * Marca ou desmarca o selo "Resolveu minha dúvida" em uma resposta.
   * Regras:
   * - Apenas o AUTOR DA PERGUNTA pode marcar/desmarcar.
   * - Moderador NÃO pode marcar "Resolveu" se não for o autor da pergunta.
   * - Visitante não marca nada.
   * - Alternância: se a resposta já possui resolveu, remove.
   * - Máximo de 1 resposta com resolveu por pergunta (marcar outra troca a anterior).
   * - Status da pergunta vira "respondida" se houver pelo menos uma com resolveu OU verificada; volta a "aberta" se não houver nenhuma.
   * 
   * @param {string} respostaId 
   * @returns {Promise<Object>} Resposta atualizada
   */
  async function marcarResolveu(respostaId) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para indicar se a resposta resolveu sua dúvida.');
    }

    if (!respostaId) {
      throw new Error('ID da resposta não informado.');
    }

    const respostas = lerRespostasRaw();
    const resposta = respostas.find(r => r.id === respostaId);
    if (!resposta) {
      throw new Error('Resposta não encontrada.');
    }

    const perguntas = lerPerguntasRaw();
    const pergunta = perguntas.find(p => p.id === resposta.perguntaId);
    if (!pergunta) {
      throw new Error('Pergunta correspondente não encontrada.');
    }

    const ehAutorPergunta = ehMesmoAutor(usuario, pergunta.autor);
    if (!ehAutorPergunta) {
      throw new Error('Apenas o autor da pergunta pode marcar ou desmarcar o selo "Resolveu minha dúvida".');
    }

    const estavaMarcada = !!resposta.resolveu;

    // Desmarca qualquer outra resposta desta pergunta e alterna a atual
    respostas.forEach(r => {
      if (r.perguntaId === pergunta.id) {
        if (r.id === respostaId) {
          r.resolveu = !estavaMarcada;
        } else {
          r.resolveu = false;
        }
      }
    });

    atualizarStatusPerguntaAposSelos(pergunta, respostas);

    salvarRespostasRaw(respostas);
    salvarPerguntasRaw(perguntas);

    return { ...resposta, resolveu: !estavaMarcada };
  }

  /**
   * Marca ou desmarca o selo "Resposta oficial verificada" em uma resposta.
   * Regras:
   * - Apenas o MODERADOR pode marcar/desmarcar.
   * - Autor comum não pode marcar como oficial verificada.
   * - Visitante não marca nada.
   * - Alternância: se a resposta já possui verificada, remove.
   * - Máximo de 1 resposta com verificada por pergunta (marcar outra troca a anterior).
   * - Status da pergunta vira "respondida" se houver pelo menos uma com resolveu OU verificada; volta a "aberta" se não houver nenhuma.
   * 
   * @param {string} respostaId 
   * @returns {Promise<Object>} Resposta atualizada
   */
  async function marcarVerificada(respostaId) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem marcar ou desmarcar o selo "Resposta oficial verificada".');
    }

    if (!respostaId) {
      throw new Error('ID da resposta não informado.');
    }

    const respostas = lerRespostasRaw();
    const resposta = respostas.find(r => r.id === respostaId);
    if (!resposta) {
      throw new Error('Resposta não encontrada.');
    }

    const perguntas = lerPerguntasRaw();
    const pergunta = perguntas.find(p => p.id === resposta.perguntaId);
    if (!pergunta) {
      throw new Error('Pergunta correspondente não encontrada.');
    }

    const estavaMarcada = !!resposta.verificada;

    // Desmarca qualquer outra resposta desta pergunta e alterna a atual
    respostas.forEach(r => {
      if (r.perguntaId === pergunta.id) {
        if (r.id === respostaId) {
          r.verificada = !estavaMarcada;
        } else {
          r.verificada = false;
        }
      }
    });

    atualizarStatusPerguntaAposSelos(pergunta, respostas);

    salvarRespostasRaw(respostas);
    salvarPerguntasRaw(perguntas);

    return { ...resposta, verificada: !estavaMarcada };
  }

  /**
   * Registro interno de ações de moderação (histórico auditável).
   */
  async function registrarAcaoInterna({ usuario, tipo, itemId, acao, motivo }) {
    const registros = lerRegistroAcoesRaw();
    const novoRegistro = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      moderador: {
        id: usuario.id,
        nome: usuario.nome,
        papel: usuario.papel,
        orgao: usuario.orgao
      },
      tipo,
      itemId,
      acao,
      motivo: (motivo || '').trim(),
      data: new Date().toISOString()
    };
    registros.unshift(novoRegistro);
    salvarRegistroAcoesRaw(registros);
    return novoRegistro;
  }

  /**
   * Registra uma ação de moderação.
   * Restrito exclusivamente ao papel de moderador.
   * 
   * @param {Object} dados
   * @param {'pergunta'|'resposta'} dados.tipo
   * @param {string} dados.itemId
   * @param {'ocultar'|'mostrar'|'fixar'|'desafixar'|'acatar'|'arquivar'} dados.acao
   * @param {string} [dados.motivo]
   * @returns {Promise<Object>}
   */
  async function registrarAcao({ tipo, itemId, acao, motivo }) {
    await delay();
    const usuario = await usuarioAtual();
    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem registrar ações de moderação.');
    }
    return registrarAcaoInterna({ usuario, tipo, itemId, acao, motivo });
  }

  /**
   * Monta um resumo seguro do item referenciado para o painel de moderação.
   */
  function montarResumoItem(tipo, itemId, perguntasMap, respostasMap) {
    if (tipo === 'pergunta') {
      const p = perguntasMap.get(itemId);
      return {
        existe: !!p,
        tipo: 'pergunta',
        perguntaId: itemId,
        titulo: p ? p.titulo : '(Pergunta removida)',
        texto: p ? p.texto : '',
        status: p ? p.status : 'removida',
        autor: p ? p.autor : null
      };
    }
    if (tipo === 'resposta') {
      const r = respostasMap.get(itemId);
      const p = r ? perguntasMap.get(r.perguntaId) : null;
      return {
        existe: !!r,
        tipo: 'resposta',
        perguntaId: r ? r.perguntaId : '',
        perguntaTitulo: p ? p.titulo : '(Pergunta removida)',
        titulo: p ? p.titulo : '(Pergunta removida)',
        texto: r ? r.texto : '(Resposta removida)',
        status: r ? r.status : 'removida',
        autor: r ? r.autor : null
      };
    }
    return {
      existe: false,
      tipo,
      perguntaId: '',
      titulo: '(Item desconhecido)',
      texto: '',
      status: 'desconhecido',
      autor: null
    };
  }

  /**
   * Lista o registro de ações de moderação (da mais recente para a mais antiga).
   * Restrito ao moderador.
   * 
   * @returns {Promise<Array>}
   */
  async function listarRegistro() {
    await delay();
    const usuario = await usuarioAtual();
    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem visualizar o registro de ações.');
    }
    const registros = lerRegistroAcoesRaw();
    const perguntasMap = new Map(lerPerguntasRaw().map(p => [p.id, p]));
    const respostasMap = new Map(lerRespostasRaw().map(r => [r.id, r]));

    return registros
      .map(r => ({
        ...r,
        itemResumo: montarResumoItem(r.tipo, r.itemId, perguntasMap, respostasMap)
      }))
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
  }

  /**
   * Lista todas as perguntas e respostas atualmente ocultas pela moderação.
   * Restrito exclusivamente ao moderador.
   * 
   * @returns {Promise<Array>}
   */
  async function listarConteudosOcultos() {
    await delay();
    const usuario = await usuarioAtual();
    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem visualizar conteúdos ocultos.');
    }

    const perguntas = lerPerguntasRaw();
    const respostas = lerRespostasRaw();
    const perguntasMap = new Map(perguntas.map(p => [p.id, p]));

    const ocultos = [];

    perguntas.forEach(p => {
      if (p.status === 'oculta') {
        ocultos.push({
          tipo: 'pergunta',
          id: p.id,
          perguntaId: p.id,
          titulo: p.titulo,
          texto: p.texto,
          categoria: p.categoria,
          autor: p.autor,
          data: p.data,
          motivoOcultacao: p.motivoOcultacao || 'Ocultado pela moderação',
          ocultadoPor: p.ocultadoPor || null,
          ocultadoEm: p.ocultadoEm || p.data
        });
      }
    });

    respostas.forEach(r => {
      if (r.status === 'oculta') {
        const pai = perguntasMap.get(r.perguntaId);
        ocultos.push({
          tipo: 'resposta',
          id: r.id,
          perguntaId: r.perguntaId,
          perguntaTitulo: pai ? pai.titulo : '(Pergunta removida)',
          titulo: pai ? pai.titulo : '(Pergunta removida)',
          texto: r.texto,
          autor: r.autor,
          data: r.data,
          motivoOcultacao: r.motivoOcultacao || 'Ocultado pela moderação',
          ocultadoPor: r.ocultadoPor || null,
          ocultadoEm: r.ocultadoEm || r.data
        });
      }
    });

    ocultos.sort((a, b) => new Date(b.ocultadoEm || b.data).getTime() - new Date(a.ocultadoEm || a.data).getTime());
    return ocultos;
  }

  /**
   * Modera uma pergunta ou resposta (ações: ocultar, mostrar, marcarRespondida, fixar).
   * Restrito exclusivamente ao papel de moderador.
   * 
   * @param {'pergunta'|'resposta'} tipo 
   * @param {string} id 
   * @param {'ocultar'|'mostrar'|'marcarRespondida'|'fixar'} acao 
   * @param {string} [motivo] Motivo curto (para a ação 'ocultar')
   * @returns {Promise<Object>} Item modificado
   */
  async function moderarItem(tipo, id, acao, motivo = '') {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores têm permissão para moderar itens.');
    }

    if (tipo === 'pergunta') {
      const perguntas = lerPerguntasRaw();
      const item = perguntas.find(p => p.id === id);
      if (!item) throw new Error('Pergunta não encontrada.');

      let acaoRegistrada = acao;
      let motivoFinal = (motivo || '').trim();

      switch (acao) {
        case 'ocultar': {
          motivoFinal = motivoFinal || 'Ocultado pela moderação';
          item.status = 'oculta';
          item.motivoOcultacao = motivoFinal;
          item.ocultadoPor = {
            id: usuario.id,
            nome: usuario.nome,
            papel: usuario.papel,
            orgao: usuario.orgao
          };
          item.ocultadoEm = new Date().toISOString();
          break;
        }
        case 'mostrar': {
          motivoFinal = motivoFinal || 'Item tornado público';
          delete item.motivoOcultacao;
          delete item.ocultadoPor;
          delete item.ocultadoEm;
          const respostas = lerRespostasRaw();
          const respostasDesta = respostas.filter(r => r.perguntaId === item.id && r.status !== 'oculta');
          const temSelo = respostasDesta.some(r => r.resolveu || r.verificada);
          item.status = temSelo ? 'respondida' : 'aberta';
          break;
        }
        case 'marcarRespondida':
          item.status = 'respondida';
          break;
        case 'fixar':
          if (item.fixada) {
            item.fixada = false;
            acaoRegistrada = 'desafixar';
            motivoFinal = motivoFinal || 'Desafixado do topo';
          } else {
            item.fixada = true;
            acaoRegistrada = 'fixar';
            motivoFinal = motivoFinal || 'Fixado no topo';
          }
          break;
        default:
          throw new Error(`Ação de moderação desconhecida: ${acao}`);
      }

      salvarPerguntasRaw(perguntas);

      if (['ocultar', 'mostrar', 'fixar', 'desafixar'].includes(acaoRegistrada)) {
        await registrarAcaoInterna({
          usuario,
          tipo: 'pergunta',
          itemId: id,
          acao: acaoRegistrada,
          motivo: motivoFinal
        });
      }

      return { ...item };
    }

    if (tipo === 'resposta') {
      const respostas = lerRespostasRaw();
      const item = respostas.find(r => r.id === id);
      if (!item) throw new Error('Resposta não encontrada.');

      let motivoFinal = (motivo || '').trim();

      switch (acao) {
        case 'ocultar': {
          motivoFinal = motivoFinal || 'Ocultado pela moderação';
          item.status = 'oculta';
          item.motivoOcultacao = motivoFinal;
          item.ocultadoPor = {
            id: usuario.id,
            nome: usuario.nome,
            papel: usuario.papel,
            orgao: usuario.orgao
          };
          item.ocultadoEm = new Date().toISOString();
          break;
        }
        case 'mostrar': {
          motivoFinal = motivoFinal || 'Item tornado público';
          item.status = 'visivel';
          delete item.motivoOcultacao;
          delete item.ocultadoPor;
          delete item.ocultadoEm;
          break;
        }
        default:
          throw new Error(`Ação de moderação desconhecida para resposta: ${acao}`);
      }

      salvarRespostasRaw(respostas);

      const perguntas = lerPerguntasRaw();
      const pergunta = perguntas.find(p => p.id === item.perguntaId);
      if (pergunta) {
        atualizarStatusPerguntaAposSelos(pergunta, respostas);
        salvarPerguntasRaw(perguntas);
      }

      await registrarAcaoInterna({
        usuario,
        tipo: 'resposta',
        itemId: id,
        acao,
        motivo: motivoFinal
      });

      return { ...item };
    }

    throw new Error(`Tipo de item inválido para moderação: ${tipo}`);
  }

  const MOTIVOS_DENUNCIA_VALIDOS = [
    'ofensivo',
    'dados_sigilosos',
    'spam',
    'fora_do_tema',
    'outro'
  ];

  /**
   * Envia uma denúncia de pergunta ou resposta.
   * Regras:
   * - Só Usuário e Moderador denunciam (visitante rejeitado).
   * - Ninguém denuncia o próprio conteúdo.
   * - A mesma pessoa denuncia o mesmo item uma única vez.
   * - Motivo deve ser: "ofensivo", "dados_sigilosos", "spam", "fora_do_tema" ou "outro".
   * - Detalhe obrigatório se "outro", até 300 caracteres.
   * 
   * @param {Object} dados
   * @param {'pergunta'|'resposta'} dados.tipo
   * @param {string} dados.itemId
   * @param {'ofensivo'|'dados_sigilosos'|'spam'|'fora_do_tema'|'outro'} dados.motivo
   * @param {string} [dados.detalhe]
   * @returns {Promise<Object>} Denúncia registrada
   */
  async function denunciar({ tipo, itemId, motivo, detalhe = '' }) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel === 'visitante') {
      throw new Error('Entre como usuário para enviar uma denúncia.');
    }

    if (tipo !== 'pergunta' && tipo !== 'resposta') {
      throw new Error('Tipo de denúncia inválido. Deve ser "pergunta" ou "resposta".');
    }

    if (!itemId) {
      throw new Error('ID do item denunciado não informado.');
    }

    if (!MOTIVOS_DENUNCIA_VALIDOS.includes(motivo)) {
      throw new Error('Motivo de denúncia inválido.');
    }

    const det = (detalhe || '').trim();
    if (motivo === 'outro' && !det) {
      throw new Error('O detalhamento é obrigatório quando o motivo for "outro".');
    }

    if (det.length > 300) {
      throw new Error('O detalhamento não pode ultrapassar 300 caracteres.');
    }

    // Localiza o item e valida autoria
    let itemAutor = null;
    if (tipo === 'pergunta') {
      const perguntas = lerPerguntasRaw();
      const p = perguntas.find(x => x.id === itemId);
      if (!p) throw new Error('Pergunta denunciada não encontrada.');
      itemAutor = p.autor;
    } else {
      const respostas = lerRespostasRaw();
      const r = respostas.find(x => x.id === itemId);
      if (!r) throw new Error('Resposta denunciada não encontrada.');
      itemAutor = r.autor;
    }

    // Ninguém denuncia o próprio conteúdo
    if (ehMesmoAutor(usuario, itemAutor)) {
      throw new Error('Você não pode denunciar o seu próprio conteúdo.');
    }

    // A mesma pessoa denuncia o mesmo item uma única vez
    const denuncias = lerDenunciasRaw();
    const jaDenunciouAnteriormente = denuncias.some(
      d => d.tipo === tipo && d.itemId === itemId && ehMesmoAutor(usuario, d.denunciante)
    );
    if (jaDenunciouAnteriormente) {
      throw new Error('Você já denunciou este item anteriormente.');
    }

    const novaDenuncia = {
      id: `den-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tipo,
      itemId,
      motivo,
      detalhe: det,
      denunciante: {
        id: usuario.id,
        nome: usuario.nome,
        papel: usuario.papel,
        orgao: usuario.orgao
      },
      data: new Date().toISOString(),
      status: 'pendente' // "pendente", "arquivada" ou "acatada"
    };

    denuncias.unshift(novaDenuncia);
    salvarDenunciasRaw(denuncias);

    return { ...novaDenuncia };
  }

  /**
   * Lista denúncias registradas.
   * Restrito exclusivamente a moderadores.
   * 
   * @param {Object} [filtros={}]
   * @param {string} [filtros.status='todos'] 'todos', 'pendente', 'arquivada', 'acatada'
   * @returns {Promise<Array>}
   */
  async function listarDenuncias({ status = 'todos' } = {}) {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem visualizar a lista de denúncias.');
    }

    const denuncias = lerDenunciasRaw();
    const perguntasMap = new Map(lerPerguntasRaw().map(p => [p.id, p]));
    const respostasMap = new Map(lerRespostasRaw().map(r => [r.id, r]));

    const filtradas = status && status !== 'todos'
      ? denuncias.filter(d => d.status === status)
      : denuncias;

    return filtradas.map(d => ({
      ...d,
      itemResumo: montarResumoItem(d.tipo, d.itemId, perguntasMap, respostasMap)
    }));
  }

  /**
   * Resolve uma denúncia (acatar ou arquivar).
   * Restrito ao moderador.
   * Se 'acatar': oculta o item e marca a denúncia como acatada; as outras pendentes do mesmo item também ficam acatadas.
   * Se 'arquivar': mantém o item e marca a denúncia como arquivada.
   * 
   * @param {string} id ID da denúncia
   * @param {'acatar'|'arquivar'} acao
   * @param {string} [motivo=''] Motivo curto ao acatar/ocultar o conteúdo
   * @returns {Promise<Object>}
   */
  async function resolverDenuncia(id, acao, motivo = '') {
    await delay();
    const usuario = await usuarioAtual();

    if (usuario.papel !== 'moderador') {
      throw new Error('Apenas moderadores podem resolver denúncias.');
    }

    if (!id) throw new Error('ID da denúncia não informado.');
    if (acao !== 'acatar' && acao !== 'arquivar') {
      throw new Error(`Ação inválida para resolver denúncia: ${acao}`);
    }

    const denuncias = lerDenunciasRaw();
    const denuncia = denuncias.find(d => d.id === id);
    if (!denuncia) throw new Error('Denúncia não encontrada.');

    const agoraIso = new Date().toISOString();

    if (acao === 'acatar') {
      const motivoInformado = typeof motivo === 'string'
        ? motivo.trim()
        : (motivo && typeof motivo.motivo === 'string' ? motivo.motivo.trim() : '');
      const motivoOcult = motivoInformado || (denuncia.motivo === 'outro'
        ? (denuncia.detalhe ? `Denúncia acatada: ${denuncia.detalhe}` : 'Denúncia acatada')
        : `Denúncia acatada (${denuncia.motivo})`);

      // 1. Oculta o item e guarda motivoOcultacao e quem ocultou
      if (denuncia.tipo === 'pergunta') {
        const perguntas = lerPerguntasRaw();
        const p = perguntas.find(x => x.id === denuncia.itemId);
        if (p) {
          p.status = 'oculta';
          p.motivoOcultacao = motivoOcult;
          p.ocultadoPor = {
            id: usuario.id,
            nome: usuario.nome,
            papel: usuario.papel,
            orgao: usuario.orgao
          };
          p.ocultadoEm = agoraIso;
          salvarPerguntasRaw(perguntas);
        }
      } else if (denuncia.tipo === 'resposta') {
        const respostas = lerRespostasRaw();
        const r = respostas.find(x => x.id === denuncia.itemId);
        if (r) {
          r.status = 'oculta';
          r.motivoOcultacao = motivoOcult;
          r.ocultadoPor = {
            id: usuario.id,
            nome: usuario.nome,
            papel: usuario.papel,
            orgao: usuario.orgao
          };
          r.ocultadoEm = agoraIso;
          salvarRespostasRaw(respostas);

          const perguntas = lerPerguntasRaw();
          const p = perguntas.find(x => x.id === r.perguntaId);
          if (p) {
            atualizarStatusPerguntaAposSelos(p, respostas);
            salvarPerguntasRaw(perguntas);
          }
        }
      }

      // 2. Marca a denúncia como acatada; as outras pendentes do mesmo item também ficam acatadas
      denuncias.forEach(d => {
        if (d.id === id || (d.tipo === denuncia.tipo && d.itemId === denuncia.itemId && d.status === 'pendente')) {
          d.status = 'acatada';
          d.resolvidaEm = agoraIso;
          d.resolvidaPor = {
            id: usuario.id,
            nome: usuario.nome,
            papel: usuario.papel,
            orgao: usuario.orgao
          };
        }
      });
      salvarDenunciasRaw(denuncias);

      // 3. Registra ação de 'acatar'
      await registrarAcaoInterna({
        usuario,
        tipo: denuncia.tipo,
        itemId: denuncia.itemId,
        acao: 'acatar',
        motivo: motivoOcult
      });
    } else if (acao === 'arquivar') {
      denuncia.status = 'arquivada';
      denuncia.resolvidaEm = agoraIso;
      denuncia.resolvidaPor = {
        id: usuario.id,
        nome: usuario.nome,
        papel: usuario.papel,
        orgao: usuario.orgao
      };
      salvarDenunciasRaw(denuncias);

      // Registra ação de 'arquivar'
      await registrarAcaoInterna({
        usuario,
        tipo: denuncia.tipo,
        itemId: denuncia.itemId,
        acao: 'arquivar',
        motivo: `Denúncia arquivada: ${denuncia.motivo}`
      });
    }

    return { ...denuncia };
  }

  /**
   * Helper para checar se o usuário atual já denunciou determinado item.
   * 
   * @param {Object} dados
   * @param {'pergunta'|'resposta'} dados.tipo
   * @param {string} dados.itemId
   * @returns {Promise<boolean>}
   */
  async function jaDenunciou({ tipo, itemId }) {
    await delay();
    const usuario = await usuarioAtual();
    if (!usuario || usuario.papel === 'visitante') return false;
    const denuncias = lerDenunciasRaw();
    return denuncias.some(
      d => d.tipo === tipo && d.itemId === itemId && ehMesmoAutor(usuario, d.denunciante)
    );
  }

  /**
   * Helper para obter um Set com todos os pares "tipo:itemId" denunciados pelo usuário atual.
   * 
   * @returns {Promise<Set<string>>}
   */
  async function listarIdsDenunciadosPorMim() {
    await delay();
    const usuario = await usuarioAtual();
    if (!usuario || usuario.papel === 'visitante') return new Set();
    const denuncias = lerDenunciasRaw();
    const meus = denuncias.filter(d => ehMesmoAutor(usuario, d.denunciante));
    return new Set(meus.map(d => `${d.tipo}:${d.itemId}`));
  }

  // Objeto de exportação
  const api = {
    listarPerguntas,
    obterPergunta,
    criarPergunta,
    editarPergunta,
    listarRespostas,
    criarResposta,
    editarResposta,
    excluirResposta,
    marcarResolveu,
    marcarVerificada,
    moderarItem,
    denunciar,
    listarDenuncias,
    resolverDenuncia,
    listarConteudosOcultos,
    registrarAcao,
    listarRegistro,
    jaDenunciou,
    listarIdsDenunciadosPorMim,
    usuarioAtual,
    entrar,
    sair,
    resetarDados,
    CATEGORIAS: [...CATEGORIAS_VALIDAS]
  };

  // Exposição global para navegadores sem exigir bundler
  if (typeof window !== 'undefined') {
    window.listarPerguntas = listarPerguntas;
    window.obterPergunta = obterPergunta;
    window.criarPergunta = criarPergunta;
    window.editarPergunta = editarPergunta;
    window.listarRespostas = listarRespostas;
    window.criarResposta = criarResposta;
    window.editarResposta = editarResposta;
    window.excluirResposta = excluirResposta;
    window.marcarResolveu = marcarResolveu;
    window.marcarVerificada = marcarVerificada;
    window.moderarItem = moderarItem;
    window.denunciar = denunciar;
    window.listarDenuncias = listarDenuncias;
    window.resolverDenuncia = resolverDenuncia;
    window.listarConteudosOcultos = listarConteudosOcultos;
    window.registrarAcao = registrarAcao;
    window.listarRegistro = listarRegistro;
    window.jaDenunciou = jaDenunciou;
    window.listarIdsDenunciadosPorMim = listarIdsDenunciadosPorMim;
    window.usuarioAtual = usuarioAtual;
    window.entrar = entrar;
    window.sair = sair;
    window.resetarDados = resetarDados;
    window.SEIForumAPI = api;
    window.SeiAPI = api;
  }

  // Compatibilidade com módulos Node.js / CommonJS se aplicável
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

})(typeof window !== 'undefined' ? window : globalThis);

