# SEI Bahia · Capacitação de Servidores Municipais

Portal de capacitação e base de conhecimento para servidores e servidoras municipais no uso do **SEI Bahia** (Sistema Eletrônico de Informações).

O projeto foi estruturado de forma **modular, limpa e expansível**, separando claramente arquivos HTML por tela, folhas de estilo CSS e scripts JavaScript, sem dependência de frameworks ou compiladores.

---

## 📂 Estrutura de Arquivos

```text
siteSEI/
├── index.html            # Página de Início (Apresentação do Projeto, Trilhas e Recursos)
├── apostila.html         # Página da Apostila (6 Capítulos e Acesso ao PDF Oficial)
├── faq.html              # Página de Perguntas Frequentes (21 dúvidas, busca e acordeão)
├── forum.html            # Fórum de Dúvidas (lista, busca, filtros, nova pergunta e denúncias)
├── pergunta.html         # Página de Detalhes da Pergunta (edição, respostas, selos e denúncias)
├── moderacao.html        # Painel de Moderação (denúncias, conteúdos ocultos, fixadas e registro)
├── guia-pratico-sei.pdf  # Apostila Oficial em PDF (Guia Prático do SEI Bahia)
├── README.md             # Documentação do projeto
├── css/
│   ├── global.css        # Design System: variáveis de cores, card central, cabeçalho e menu
│   ├── inicio.css        # Estilos da página de Início (banner hero, sobre o projeto, módulos)
│   ├── faq.css           # Estilos da página de FAQ (busca, chips, acordeão e hero FAQ)
│   └── forum.css         # Estilos do Fórum, Página da Pergunta e Painel de Moderação
└── js/
    ├── theme.js          # Gerenciador global de Dark Mode e item dinâmico "MODERAÇÃO" no menu
    ├── faq-data.js       # Banco de dados das 21 perguntas e respostas do FAQ
    ├── faq.js            # Lógica da busca, filtros por chips, acordeão e acessibilidade do FAQ
    ├── api.js            # Camada de dados do Fórum (window.SeiAPI / window.SEIForumAPI, única a usar localStorage)
    ├── forum.js          # Interface e interações da lista de perguntas em forum.html
    ├── pergunta.js       # Interface da pergunta, respostas, selos e denúncias em pergunta.html
    └── moderacao.js      # Interface do Painel de Moderação em moderacao.html
```

---

## 🖥️ Telas do Portal

### 1. Início (`index.html`)
- **Banner de Boas-vindas:** Apresentação da capacitação com chamada direta para o FAQ e para a Apostila.
- **Seção Sobre o Projeto:** Apresentação institucional sobre o material de apoio para capacitação de servidores municipais da Bahia, alinhamento à apostila "Guia Prático do SEI" e ao curso SEI! USAR (Escola Virtual Gov - EV.G), créditos da parceria (FAPESB, IFBA Campus Paulo Afonso e NCTI) e atalhos rápidos.
- **Trilhas de Aprendizagem (4 Módulos):** *Acesso e Ambientação*, *Gestão de Processos*, *Documentos & Assinatura* e *Blocos de Trabalho*.
- **Painel de Indicadores:** Métricas de tramitação 100% eletrônica, transparência e agilidade.

### 2. Apostila (`apostila.html`)
- Apresentação dos **6 capítulos** estruturais do manual de capacitação municipal:
  1. *Introdução*
  2. *Operações com processos*
  3. *Operações com documentos*
  4. *Utilização de blocos*
  5. *Recuperação de informações*
  6. *Usuários externos*
- Botões para **"Abrir no navegador"** e **"Baixar PDF"** do guia oficial (`guia-pratico-sei.pdf`).

### 3. FAQ (`faq.html`)
- **Busca em tempo real:** Ignora acentos e maiúsculas, com destaque de termos encontrados via `<mark>`.
- **Filtros por tema (chips com contador):** *Todos (21)*, *Acesso (3)*, *Processos (5)*, *Documentos (4)*, *Blocos (3)*, *Busca (4)* e *Usuários externos (2)*.
- **Acordeão animado e acessível:** Estruturado com `grid-template-rows: 0fr → 1fr`, atributos ARIA (`aria-expanded`, `aria-controls`) e referências à apostila.

### 4. Fórum de Dúvidas (`forum.html` e `pergunta.html`) — Protótipo
- **Persistência local:** Todos os dados do protótipo ficam salvos no navegador via `js/api.js` (prefixo `seiforum:` no `localStorage`) e podem ser restaurados com o botão **Resetar dados de exemplo**.
- **Simulador de perfis:** Permite alternar dinamicamente (sem recarregar a página) entre **Visitante**, **Usuário** (*Maria Souza · SEC*) e **Moderador** (*João Lima · SAEB*).
- **Busca e filtros:** Busca em tempo real, filtros por tema e filtros por situação (*Todos os status*, *Abertas*, *Respondidas*, *Com resposta verificada*, além de *Ocultas* visível apenas ao moderador).
- **Dois selos independentes nas respostas:**
  - **Resolveu minha dúvida:** Marcado/desmarcado exclusivamente pelo **autor da pergunta** (máximo de 1 por pergunta).
  - **Resposta oficial verificada:** Marcado/desmarcado exclusivamente pelo **moderador** (máximo de 1 por pergunta).
  - Uma mesma resposta pode receber ambos os selos; respostas verificadas têm prioridade na ordenação, seguidas por respostas marcadas como resolvidas.
- **Regras de autoria e moderação:**
  - **Editar e excluir (perguntas e respostas):** Apenas o **autor** do item pode editar ou excluir seu próprio conteúdo (inclusive quando o autor for o moderador). O moderador **não** edita nem exclui conteúdo de outras pessoas.
  - **Moderação em conteúdo alheio:** O moderador pode ocultar/restaurar com registro de motivo, fixar/desafixar perguntas no topo, verificar respostas, denunciar e resolver denúncias.
  - **Denúncias e aviso de conteúdo oculto:** Usuários e moderadores podem denunciar conteúdo de terceiros (motivos pré-definidos ou *Outro* com detalhamento). Itens ocultos exibem faixa com o motivo apenas para o autor e para a moderação.

### 5. Painel de Moderação (`moderacao.html`)
- **Link dinâmico no menu:** O item **MODERAÇÃO** com o contador de denúncias pendentes aparece no menu apenas quando o perfil ativo é **Moderador**, atualizando sem recarregar a página.
- **Acesso restrito:** Visitantes e usuários comuns visualizam apenas o aviso de acesso restrito e o link de retorno ao fórum, sem carregamento de dados de moderação.
- **Abas acessíveis (`role="tablist"`):**
  1. **Denúncias:** Fila de pendentes (da mais antiga para a mais nova), com filtros (*Pendentes*, *Arquivadas*, *Acatadas*) e ações **Ocultar conteúdo** (com confirmação e motivo curto) e **Manter e arquivar**.
  2. **Conteúdos ocultos:** Lista de perguntas e respostas ocultas com motivo, autor da ocultação e ação **Restaurar**.
  3. **Perguntas fixadas:** Gerenciamento das perguntas fixadas no topo (**Desafixar**) e busca por título para fixar novas perguntas.
  4. **Registro de ações:** Tabela responsiva (rolável em telas menores) listando data, moderador, ação, item e motivo em ordem da mais recente para a mais antiga.
