// Lógica da interface do webview do microedcode.ai (executa no contexto do webview).
(function () {
  "use strict";

  const vscode = acquireVsCodeApi();

  // Modelos são fornecidos pelo backend (src/modelos.ts) e chegam via msg.config.
  var modelosAtuais = {};

  const BASE_PADRAO = {
    openai: "https://api.openai.com/v1",
    anthropic: "https://api.anthropic.com",
    deepseek: "https://api.deepseek.com",
    groq: "https://api.groq.com/openai/v1",
    kimi: "https://api.moonshot.ai/v1",
    xai: "https://api.x.ai/v1",
    mistral: "https://api.mistral.ai/v1",
    gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
    openrouter: "https://openrouter.ai/api/v1",
    ollama: "http://localhost:11434",
    "openai-compativel": "",
  };

  // Página para criar/gerenciar a chave de API de cada provedor.
  const LINK_CHAVE = {
    openai: "https://platform.openai.com/api-keys",
    anthropic: "https://console.anthropic.com/settings/keys",
    deepseek: "https://platform.deepseek.com/api_keys",
    groq: "https://console.groq.com/keys",
    kimi: "https://platform.moonshot.ai/console/api-keys",
    xai: "https://console.x.ai",
    mistral: "https://console.mistral.ai/api-keys",
    gemini: "https://aistudio.google.com/app/apikey",
    openrouter: "https://openrouter.ai/keys",
    ollama: "",
    "openai-compativel": "",
  };

  // Elementos.
  const el = {
    painelConfig: document.getElementById("painel-config"),
    painelChat: document.getElementById("painel-chat"),
    mensagens: document.getElementById("mensagens"),
    entrada: document.getElementById("entrada"),
    btnEnviar: document.getElementById("btn-enviar"),
    btnParar: document.getElementById("btn-parar"),
    btnAudio: document.getElementById("btn-audio"),
    statusModelo: document.getElementById("status-modelo"),
    chkAgente: document.getElementById("chk-agente"),
    // config
    provider: document.getElementById("cfg-provider"),
    modeloSelect: document.getElementById("cfg-modelo-select"),
    abaModelo: document.getElementById("aba-modelo"),
    abaGeral: document.getElementById("aba-geral"),
    abaRegras: document.getElementById("aba-regras"),
    grupoModelo: document.getElementById("grupo-config-modelo"),
    grupoGeral: document.getElementById("grupo-config-geral"),
    grupoRegras: document.getElementById("grupo-config-regras"),
    regrasGlobais: document.getElementById("cfg-regras-globais"),
    regrasProjeto: document.getElementById("cfg-regras-projeto"),
    regrasProjetoNome: document.getElementById("regras-projeto-nome"),
    perfil: document.getElementById("cfg-perfil"),
    btnExcluirPerfil: document.getElementById("btn-excluir-perfil"),
    cfgEditando: document.getElementById("cfg-editando"),
    chatPerfil: document.getElementById("chat-perfil"),
    btnEditarPerfilChat: document.getElementById("btn-editar-perfil-chat"),
    btnExcluirPerfilChat: document.getElementById("btn-excluir-perfil-chat"),
    baseUrl: document.getElementById("cfg-baseurl"),
    apiKey: document.getElementById("cfg-apikey"),
    statusChave: document.getElementById("cfg-status-chave"),
    linkChave: document.getElementById("cfg-link-chave"),
    temp: document.getElementById("cfg-temp"),
    tempValor: document.getElementById("cfg-temp-valor"),
    tempAviso: document.getElementById("cfg-temp-aviso"),
    validacao: document.getElementById("cfg-validacao"),
    system: document.getElementById("cfg-system"),
    aplicarAuto: document.getElementById("cfg-aplicar-auto"),
    previaAuto: document.getElementById("cfg-previa-auto"),
    previaUrl: document.getElementById("cfg-previa-url"),
    previaUrlProjeto: document.getElementById("previa-url-projeto"),
    execAuto: document.getElementById("cfg-exec-auto"),
    microfone: document.getElementById("cfg-microfone"),
    audioModelo: document.getElementById("cfg-audio-modelo"),
    audioAviso: document.getElementById("audio-aviso"),
    btnAtualizarMicrofones: document.getElementById("btn-atualizar-microfones"),
    btnPrevia: document.getElementById("btn-previa"),
    linkSobre: document.getElementById("cfg-link-sobre"),
    propaganda: document.getElementById("propaganda"),
    btnAtualizarModelos: document.getElementById("btn-atualizar-modelos"),
    btnSalvar: document.getElementById("btn-salvar"),
    btnCancelar: document.getElementById("btn-cancelar"),
    selIdioma: document.getElementById("sel-idioma"),
    // historico e about
    painelHistorico: document.getElementById("painel-historico"),
    painelAbout: document.getElementById("painel-about"),
    painelAlteracoes: document.getElementById("painel-alteracoes"),
    listaHistorico: document.getElementById("lista-historico"),
    listaAlteracoes: document.getElementById("lista-alteracoes"),
    btnFecharHistorico: document.getElementById("btn-fechar-historico"),
    btnFecharAbout: document.getElementById("btn-fechar-about"),
    btnFecharAlteracoes: document.getElementById("btn-fechar-alteracoes"),
    btnFecharConfig: document.getElementById("btn-fechar-config"),
    btnApagarHistorico: document.getElementById("btn-apagar-historico"),
    btnReverterTudo: document.getElementById("btn-reverter-tudo"),
    btnAlteracoes: document.getElementById("btn-alteracoes"),
    alteracoesContador: document.getElementById("alteracoes-contador"),
    aboutVersao: document.getElementById("about-versao"),
    btnHistorico: document.getElementById("btn-historico"),
    btnAbout: document.getElementById("btn-about"),
  };

  let configAtual = {};
  let i18n = {};
  let gerando = false;
  var ditadoGravando = false;

  // Traduz uma chave (substitui %s pelos argumentos extras).
  function _t(chave, a1, a2) {
    var t = i18n[chave] || chave;
    if (typeof a1 !== "undefined") { t = t.replace("%s", a1); }
    if (typeof a2 !== "undefined") { t = t.replace("%s", a2); }
    return t;
  }

  /** Aplica o i18n a todos os elementos com data-i18n, data-i18n-title e data-i18n-placeholder. */
  function aplicarI18n() {
    // data-i18n (textContent para texto puro, innerHTML para html)
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var chave = el.getAttribute("data-i18n");
      var texto = i18n[chave] || chave;
      // Se o texto original contém HTML, usa innerHTML; senão textContent
      if (/<[a-z][\s\S]*>/i.test(texto)) {
        el.innerHTML = texto;
      } else {
        el.textContent = texto;
      }
    });
    // data-i18n-title
    document.querySelectorAll("[data-i18n-title]").forEach(function (el) {
      var chave = el.getAttribute("data-i18n-title");
      el.title = i18n[chave] || chave;
    });
    // data-i18n-placeholder
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var chave = el.getAttribute("data-i18n-placeholder");
      el.placeholder = i18n[chave] || chave;
    });
  }
  let bolhaAtual = null; // elemento .conteudo da resposta em andamento
  let textoAtual = ""; // texto bruto acumulado da resposta

  // ----------------------- Utilidades ----------------------- //

  function escaparHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderInline(s) {
    s = escaparHtml(s);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\n/g, "<br>");
    return s;
  }

  function renderMarkdown(texto) {
    const partes = texto.split("```");
    let html = "";
    for (let i = 0; i < partes.length; i++) {
      if (i % 2 === 1) {
        let bloco = partes[i];
        const quebra = bloco.indexOf("\n");
        if (quebra >= 0) {
          bloco = bloco.slice(quebra + 1);
        }
        html += "<pre><code>" + escaparHtml(bloco) + "</code></pre>";
      } else {
        html += renderInline(partes[i]);
      }
    }
    return html;
  }

  // Indica se o modo agente está ativo (o código dos arquivos é exibido na aba
  // do editor, em tempo real, e não dentro do próprio chat).
  function emModoAgente() {
    return !!(configAtual && configAtual.modoAgente);
  }

  /**
   * Remove do texto os blocos que não devem aparecer no chat:
   * - blocos de ação internos (```forge:acao / ```forge:escrever), que são
   *   protocolo entre a extensão e o modelo;
   * - blocos markdown de arquivo (```cs:src/Arquivo.cs) no modo agente, pois o
   *   código é gravado e visualizado em tempo real na aba do editor.
   *
   * Como o texto chega picotado (streaming), um bloco pode estar incompleto
   * ainda (sem o ``` de fechamento). Nesse caso escondemos o que já foi
   * digitado e mostramos um indicador curto no lugar, até o bloco fechar.
   */
  function textoLimpoParaExibir(texto) {
    // 1) Remove os blocos de ação já completos.
    var limpo = texto
      .replace(/```forge:acao\s*[\s\S]*?```/g, "")
      .replace(/```forge:escrever[^\n]*\n[\s\S]*?```/g, "");

    // 1.1) Blocos XML/DSML: alguns modelos emitem < | | DSML | | invoke ...>
    // em vez dos blocos acima; o backend converte, aqui só escondemos da tela.
    limpo = limpo
      .replace(/<[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*(?:calls|invoke)\b[\s\S]*?<\/[^>]*(?:calls|invoke)>/gi, "")
      .replace(/<invoke\b[^>]*name="forge[:_-][^"]*"[^>]*>[\s\S]*?<\/invoke>/gi, "")
      .replace(/<\/?[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*(?:calls|invoke)>/gi, "");

    // Bloco DSML ainda aberto (sendo gerado pelo modelo).
    var dsmlAberto = limpo.match(/<[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*invoke\b/i);
    if (dsmlAberto) {
      limpo = limpo.slice(0, dsmlAberto.index).replace(/\s+$/, "");
      limpo += "\n\n\u2699 " + _t("agentExecuting", "a\u00e7\u00e3o") + "\u2026";
      return limpo;
    }

    // 2) Bloco de ação ainda aberto (sendo gerado pelo modelo).
    var acaoAberta = limpo.match(/```forge:(acao|escrever)/);
    if (acaoAberta) {
      limpo = limpo.slice(0, acaoAberta.index).replace(/\s+$/, "");
      limpo += "\n\n\u2699 " + _t("agentExecuting", acaoAberta[1]) + "\u2026";
      return limpo;
    }

    if (!emModoAgente()) {
      return limpo;
    }

    // 3) Remove os blocos markdown de arquivo já completos.
    limpo = limpo.replace(/```[\w+#.-]+:\S+[^\n]*\n[\s\S]*?```/g, "");

    // 3.1) Blocos de código longos: no modo agente o código é gravado no
    // arquivo (aba do editor), então não precisa poluir o chat.
    limpo = limpo.replace(/```[^\n`]*\n([\s\S]*?)```/g, function (bloco, corpo) {
      var linhas = corpo.split("\n").length;
      return linhas >= 12 || corpo.length > 800 ? "" : bloco;
    });

    // 3.2) Bloco de código longo ainda aberto durante o streaming.
    var blocoLongoAberto = limpo.match(/```[^\n`]*\n([\s\S]*)$/);
    if (blocoLongoAberto && blocoLongoAberto[1].split("\n").length >= 12) {
      limpo = limpo.slice(0, blocoLongoAberto.index).replace(/\s+$/, "");
      limpo += "\n\n\u2699 " + _t("agentExecuting", "c\u00f3digo") + "\u2026";
    }

    // 4) Bloco de arquivo ainda aberto: corta e informa qual arquivo está sendo editado.
    var arquivoAberto = limpo.match(/```[\w+#.-]+:(\S+)[^\n]*\n?/);
    if (arquivoAberto) {
      limpo = limpo.slice(0, arquivoAberto.index).replace(/\s+$/, "");
      var caminhoEditado = arquivoAberto[1].replace(/#.*$/, "");
      limpo += "\n\n\u2699 " + _t("agentEditingFile", caminhoEditado) + "\u2026";
    }

    return limpo;
  }

  function adicionarBotoesCopia(container) {
    const pres = container.querySelectorAll("pre");
    pres.forEach(function (pre) {
      if (pre.querySelector(".btn-copiar")) {
        return;
      }
      const btn = document.createElement("button");
      btn.className = "btn-copiar";
      btn.textContent = _t("wvCopiar");
      btn.addEventListener("click", function () {
        const codigo = pre.querySelector("code");
        const texto = codigo ? codigo.innerText : pre.innerText;
        navigator.clipboard.writeText(texto).then(function () {
          btn.textContent = _t("wvCopiado");
          setTimeout(function () {
            btn.textContent = _t("wvCopiar");
          }, 1500);
        });
      });
      pre.appendChild(btn);
    });
  }

  function rolarParaBaixo() {
    el.mensagens.scrollTop = el.mensagens.scrollHeight;
  }

  function limparBoasVindas() {
    const bv = el.mensagens.querySelector(".boas-vindas");
    if (bv) {
      bv.remove();
    }
  }

  function criarBolha(chavePapel, classe) {
    limparBoasVindas();
    const bolha = document.createElement("div");
    bolha.className = "bolha " + classe;
    const cab = document.createElement("div");
    cab.className = "papel";
    cab.setAttribute("data-i18n-papel", chavePapel);
    cab.textContent = _t(chavePapel);
    const conteudo = document.createElement("div");
    conteudo.className = "conteudo";
    bolha.appendChild(cab);
    bolha.appendChild(conteudo);
    el.mensagens.appendChild(bolha);
    rolarParaBaixo();
    return conteudo;
  }

  // Exibe uma linha informando uma ação do agente (ex.: "Lendo arquivo...").
  function mostrarAcao(texto) {
    limparBoasVindas();
    const linha = document.createElement("div");
    linha.className = "acao-agente";
    linha.textContent = "\u2699 " + texto;
    el.mensagens.appendChild(linha);
    rolarParaBaixo();
  }

  // Exibe a saída de um comando executado pelo agente (npm install, testes...).
  function criarBolhaComando(comando, ok, saida) {
    const conteudo = criarBolha("wvTerminal", ok ? "assistente" : "erro");
    const titulo = document.createElement("div");
    titulo.className = "comando-titulo";
    titulo.textContent = "$ " + comando;
    conteudo.appendChild(titulo);
    const pre = document.createElement("pre");
    pre.className = "comando-saida";
    const code = document.createElement("code");
    code.textContent = saida || _t("wvNoOutput");
    pre.appendChild(code);
    conteudo.appendChild(pre);
    rolarParaBaixo();
  }

  // Cartão de autorização de comando exibido dentro do chat.
  function mostrarPedidoExecucao(msg) {
    limparBoasVindas();
    esconderPaineis();
    const card = document.createElement("div");
    card.className = "pedido-execucao";
    card.dataset.id = msg.id || "";

    const titulo = document.createElement("div");
    titulo.className = "pedido-execucao-titulo";
    titulo.setAttribute("data-i18n", "execAskTitle");
    titulo.textContent = _t("execAskTitle");
    card.appendChild(titulo);

    const pre = document.createElement("pre");
    pre.className = "pedido-execucao-comando";
    const code = document.createElement("code");
    code.textContent = msg.comando || "";
    pre.appendChild(code);
    card.appendChild(pre);

    const rotulo = document.createElement("label");
    rotulo.className = "pedido-execucao-sempre";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    const span = document.createElement("span");
    span.setAttribute("data-i18n", "execAlwaysAllow");
    span.textContent = _t("execAlwaysAllow");
    rotulo.appendChild(chk);
    rotulo.appendChild(span);
    card.appendChild(rotulo);

    const acoes = document.createElement("div");
    acoes.className = "pedido-execucao-acoes";
    const btnSim = document.createElement("button");
    btnSim.className = "primario";
    btnSim.setAttribute("data-i18n", "execRun");
    btnSim.textContent = _t("execRun");
    const btnNao = document.createElement("button");
    btnNao.className = "secundario";
    btnNao.setAttribute("data-i18n", "execCancel");
    btnNao.textContent = _t("execCancel");
    acoes.appendChild(btnSim);
    acoes.appendChild(btnNao);
    card.appendChild(acoes);

    function responder(permitir) {
      btnSim.disabled = true;
      btnNao.disabled = true;
      chk.disabled = true;
      const status = document.createElement("div");
      status.className = "pedido-execucao-status";
      const chave = permitir ? "execApproved" : "execDenied";
      status.setAttribute("data-i18n", chave);
      status.textContent = _t(chave);
      acoes.replaceWith(status);
      vscode.postMessage({
        tipo: "responderExecucao",
        id: msg.id,
        permitir: permitir,
        sempre: chk.checked,
      });
    }

    btnSim.addEventListener("click", function () {
      responder(true);
    });
    btnNao.addEventListener("click", function () {
      responder(false);
    });

    el.mensagens.appendChild(card);
    rolarParaBaixo();
  }

  // Encerra cartões de autorização que ficaram sem resposta (tarefa abortada).
  function finalizarPedidosExecucao() {
    el.mensagens.querySelectorAll(".pedido-execucao").forEach(function (card) {
      const acoes = card.querySelector(".pedido-execucao-acoes");
      if (!acoes) {
        return;
      }
      const status = document.createElement("div");
      status.className = "pedido-execucao-status";
      status.setAttribute("data-i18n", "execDenied");
      status.textContent = _t("execDenied");
      acoes.replaceWith(status);
    });
  }

  // Exibe um cartão de proposta de criação/atualização de arquivo.
  // Se msg.aplicada for true, a alteração já foi feita no arquivo (modo automático).
  function mostrarProposta(msg) {
    limparBoasVindas();
    const card = document.createElement("div");
    card.className = "proposta";
    card.dataset.id = msg.id;
    if (msg.alteracaoId) {
      card.dataset.alteracao = msg.alteracaoId;
    }

    const titulo = document.createElement("div");
    titulo.className = "proposta-titulo";
    var verbo = msg.aplicada
      ? msg.novo
        ? _t("proposalFileCreated")
        : _t("proposalFileUpdated")
      : msg.novo
      ? _t("proposalCreateFile")
      : _t("proposalUpdateFile");
    titulo.textContent = verbo + msg.caminho;
    card.appendChild(titulo);

    if (msg.descricao) {
      const desc = document.createElement("div");
      desc.className = "proposta-desc";
      desc.innerHTML = renderInline(msg.descricao);
      card.appendChild(desc);
    }

    const acoes = document.createElement("div");
    acoes.className = "proposta-acoes";

    if (!msg.aplicada) {
      const btnAplicar = document.createElement("button");
      btnAplicar.className = "primario";
      btnAplicar.textContent = _t("proposalApply");
      btnAplicar.addEventListener("click", function () {
        vscode.postMessage({ tipo: "aplicarProposta", id: msg.id });
      });
      acoes.appendChild(btnAplicar);
    }

    const btnDiff = document.createElement("button");
    btnDiff.className = "secundario";
    btnDiff.textContent = _t("proposalDiff");
    btnDiff.addEventListener("click", function () {
      vscode.postMessage({ tipo: "verDiff", id: msg.id });
    });
    acoes.appendChild(btnDiff);

    if (msg.aplicada && ehArquivoHtml(msg.caminho)) {
      acoes.appendChild(criarBotaoPrevia(msg.caminho));
    }

    // Alteração já gravada: permite desfazê-la depois.
    if (msg.aplicada && msg.alteracaoId) {
      acoes.appendChild(criarBotaoReverter(msg.alteracaoId));
    }

    if (!msg.aplicada) {
      const btnRejeitar = document.createElement("button");
      btnRejeitar.className = "secundario";
      btnRejeitar.textContent = _t("proposalReject");
      btnRejeitar.addEventListener("click", function () {
        vscode.postMessage({ tipo: "rejeitarProposta", id: msg.id });
        acoes.remove();
        const st = document.createElement("div");
        st.className = "proposta-status";
        st.textContent = _t("proposalReject");
        card.appendChild(st);
      });
      acoes.appendChild(btnRejeitar);
    }

    card.appendChild(acoes);

    if (msg.aplicada) {
      card.classList.add("proposta-aplicada");
      const st = document.createElement("div");
      st.className = "proposta-status";
      st.setAttribute("data-status-chave", "proposalApplied");
      st.textContent = _t("proposalApplied");
      card.appendChild(st);
    }

    el.mensagens.appendChild(card);
    rolarParaBaixo();
  }

  function marcarPropostaAplicada(id, caminho, alteracaoId) {
    const card = el.mensagens.querySelector('.proposta[data-id="' + id + '"]');
    if (!card) {
      return;
    }
    const acoesAntigas = card.querySelector(".proposta-acoes");
    if (acoesAntigas) {
      acoesAntigas.remove();
    }
    card.classList.add("proposta-aplicada");
    const st = document.createElement("div");
    st.className = "proposta-status";
    st.setAttribute("data-status-chave", "proposalApplied");
    st.textContent = _t("proposalApplied");
    card.appendChild(st);

    const acoes = document.createElement("div");
    acoes.className = "proposta-acoes";
    if (ehArquivoHtml(caminho)) {
      acoes.appendChild(criarBotaoPrevia(caminho));
    }
    if (alteracaoId) {
      card.dataset.alteracao = alteracaoId;
      acoes.appendChild(criarBotaoReverter(alteracaoId));
    }
    card.appendChild(acoes);
  }

  // ----------------------- Pré-visualização ----------------------- //

  function ehArquivoHtml(caminho) {
    return /\.html?$/i.test(caminho || "");
  }

  // Botão que abre a página no navegador embutido.
  function criarBotaoPrevia(caminho) {
    var btn = document.createElement("button");
    btn.className = "secundario";
    btn.textContent = "\uD83D\uDC41 " + _t("proposalPreview");
    btn.title = _t("previewTooltip");
    btn.addEventListener("click", function () {
      vscode.postMessage({ tipo: "abrirPreviaArquivo", caminho: caminho });
    });
    return btn;
  }

  // ----------------------- Envio ----------------------- //

  function enviar() {
    esconderPaineis();
    const texto = el.entrada.value.trim();
    if (texto.length === 0) {
      return;
    }
    el.entrada.value = "";
    el.entrada.style.height = "";
    // A bolha é criada pelo backend: na hora se executar, ou com o selo
    // "Na fila" se já houver uma operação em andamento.
    vscode.postMessage({ tipo: "enviar", texto: texto });
  }

  function definirGerando(estado) {
    gerando = estado;
    // Durante a execução o campo continua habilitado para permitir enfileirar
    // novas mensagens; o botão Parar cancela a operação atual e a fila.
    el.btnEnviar.disabled = false;
    el.entrada.disabled = false;
    el.btnParar.classList.toggle("oculto", !estado);
    el.btnParar.disabled = !estado;
  }

  // ----------------------- Fila de execuções ----------------------- //

  var bolhasFila = {};

  // Bolha da mensagem que ficou aguardando na fila, com selo e botão cancelar.
  function criarBolhaNaFila(id, texto) {
    var conteudo = criarBolha("wvYou", "usuario");
    conteudo.innerHTML = renderInline(texto);
    var bolha = conteudo.parentElement;

    var badge = document.createElement("span");
    badge.className = "fila-badge";
    badge.textContent = _t("queueWaiting");
    conteudo.appendChild(badge);

    var btn = document.createElement("button");
    btn.className = "fila-cancelar";
    btn.textContent = "\u00d7";
    btn.title = _t("queueCancel");
    btn.setAttribute("aria-label", _t("queueCancel"));
    btn.addEventListener("click", function () {
      vscode.postMessage({ tipo: "cancelarNaFila", id: id });
    });
    conteudo.appendChild(btn);

    bolhasFila[id] = bolha;
    rolarParaBaixo();
  }

  function limparSeloFila(bolha) {
    var badge = bolha.querySelector(".fila-badge");
    if (badge) badge.remove();
    var btn = bolha.querySelector(".fila-cancelar");
    if (btn) btn.remove();
  }

  // Começou a executar: tira o selo "Na fila".
  function marcarFilaIniciada(id) {
    var bolha = bolhasFila[id];
    if (!bolha) return;
    limparSeloFila(bolha);
    delete bolhasFila[id];
  }

  // Foi cancelada antes de executar.
  function marcarFilaCancelada(id) {
    var bolha = bolhasFila[id];
    if (!bolha) return;
    var badge = bolha.querySelector(".fila-badge");
    if (badge) {
      badge.textContent = _t("queueCancelled");
      badge.className = "fila-badge cancelada";
    }
    var btn = bolha.querySelector(".fila-cancelar");
    if (btn) btn.remove();
    delete bolhasFila[id];
  }

  // ----------------------- Histórico ----------------------- //

  function abrirHistorico() {
    esconderPaineis();
    if (el.painelHistorico) el.painelHistorico.classList.remove("oculto");
    if (el.mensagens) el.mensagens.classList.add("oculto");
  }

  function fecharHistorico() {
    if (el.painelHistorico) el.painelHistorico.classList.add("oculto");
    if (el.mensagens) el.mensagens.classList.remove("oculto");
  }

  // Últimas conversas listadas, para recriar a lista quando o idioma muda.
  var conversasCache = [];

  function renderHistorico(conversas) {
    if (!el.listaHistorico) return;
    conversasCache = conversas || [];
    el.listaHistorico.innerHTML = "";
    if (!conversas || conversas.length === 0) {
      var vazia = document.createElement("div");
      vazia.className = "item-historico";
      vazia.style.fontStyle = "italic";
      vazia.textContent = _t("historyEmptyList");
      el.listaHistorico.appendChild(vazia);
      return;
    }

    // Ordena da mais recente para mais antiga
    var ordenadas = conversas.slice().sort(function (a, b) {
      return new Date(b.data) - new Date(a.data);
    });

    for (var j = 0; j < ordenadas.length; j++) {
      var c = ordenadas[j];
      var item = document.createElement("div");
      item.className = "item-historico";
      item.dataset.id = c.id;

      var dataEl = document.createElement("div");
      dataEl.className = "item-historico-data";
      var d = new Date(c.data);
      dataEl.textContent = d.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

      var titulo = document.createElement("div");
      titulo.className = "item-historico-resumo";
      titulo.textContent = c.titulo || c.resumo || "";

      item.appendChild(dataEl);
      item.appendChild(titulo);
      item.addEventListener("click", function () {
        vscode.postMessage({ tipo: "carregarConversaPorId", id: this.dataset.id });
      });
      el.listaHistorico.appendChild(item);
    }
  }

  // ----------------------- Alterações da sessão (reverter) ----------------------- //

  // Últimas alterações informadas pelo backend (conteúdo anterior fica no backend).
  var alteracoesSessao = [];

  function abrirAlteracoes() {
    esconderPaineis();
    if (el.painelAlteracoes) el.painelAlteracoes.classList.remove("oculto");
    if (el.mensagens) el.mensagens.classList.add("oculto");
    renderAlteracoes(alteracoesSessao);
  }

  function fecharAlteracoes() {
    if (el.painelAlteracoes) el.painelAlteracoes.classList.add("oculto");
    if (el.mensagens) el.mensagens.classList.remove("oculto");
  }

  // Ícone de reverter exibido na barra de status, com a contagem pendente.
  function atualizarBadgeAlteracoes() {
    var pendentes = 0;
    for (var i = 0; i < alteracoesSessao.length; i++) {
      if (alteracoesSessao[i] && !alteracoesSessao[i].revertida) {
        pendentes++;
      }
    }
    if (el.btnAlteracoes) {
      el.btnAlteracoes.classList.toggle("oculto", pendentes === 0);
    }
    if (el.alteracoesContador) {
      el.alteracoesContador.textContent = pendentes > 0 ? " " + pendentes : "";
    }
    if (el.btnReverterTudo) {
      el.btnReverterTudo.disabled = pendentes === 0;
    }
  }

  function renderAlteracoes(itens) {
    alteracoesSessao = itens || [];
    atualizarBadgeAlteracoes();
    if (!el.listaAlteracoes) {
      return;
    }
    el.listaAlteracoes.innerHTML = "";
    if (alteracoesSessao.length === 0) {
      var vazia = document.createElement("div");
      vazia.className = "item-alteracao item-alteracao-vazia";
      vazia.textContent = _t("changesEmpty");
      el.listaAlteracoes.appendChild(vazia);
      return;
    }
    // Mais recente primeiro.
    var lista = alteracoesSessao.slice().sort(function (a, b) {
      return (b.em || 0) - (a.em || 0);
    });
    for (var i = 0; i < lista.length; i++) {
      var item = lista[i];
      var div = document.createElement("div");
      div.className = "item-alteracao" + (item.revertida ? " item-alteracao-revertida" : "");

      var info = document.createElement("div");
      info.className = "item-alteracao-info";
      var caminho = document.createElement("div");
      caminho.className = "item-alteracao-caminho";
      caminho.textContent = item.caminho;
      caminho.title = item.caminho;
      var tipo = document.createElement("div");
      tipo.className = "item-alteracao-tipo";
      tipo.textContent = item.criado ? _t("changesCreated") : _t("changesModified");
      info.appendChild(caminho);
      info.appendChild(tipo);
      div.appendChild(info);

      if (item.revertida) {
        var st = document.createElement("span");
        st.className = "item-alteracao-status";
        st.textContent = _t("changesReverted");
        div.appendChild(st);
      } else {
        var btn = criarBotaoReverter(item.id);
        btn.textContent = _t("changesRevert");
        div.appendChild(btn);
      }
      el.listaAlteracoes.appendChild(div);
    }
  }

  // Botão que pede ao backend para desfazer uma alteração específica.
  function criarBotaoReverter(alteracaoId) {
    var btn = document.createElement("button");
    btn.className = "secundario btn-reverter-alteracao";
    btn.textContent = "\u21A9 " + _t("changesRevert");
    btn.dataset.alteracao = alteracaoId;
    btn.addEventListener("click", function () {
      vscode.postMessage({ tipo: "reverterAlteracao", id: alteracaoId });
    });
    return btn;
  }

  // Marca no chat os cards cujas alterações foram revertidas.
  function marcarAlteracoesRevertidas(ids) {
    for (var i = 0; i < ids.length; i++) {
      var card = el.mensagens.querySelector(
        '.proposta[data-alteracao="' + ids[i] + '"]'
      );
      if (!card) {
        continue;
      }
      var acoes = card.querySelector(".proposta-acoes");
      if (acoes) {
        acoes.remove();
      }
      card.classList.remove("proposta-aplicada");
      card.classList.add("proposta-revertida");
      var status = card.querySelector(".proposta-status");
      if (status) {
        status.textContent = _t("changesReverted");
        status.setAttribute("data-status-chave", "changesReverted");
      }
    }
  }

  // ----------------------- About ----------------------- //

  function abrirAbout(versao) {
    esconderPaineis();
    if (el.painelAbout) el.painelAbout.classList.remove("oculto");
    if (el.mensagens) el.mensagens.classList.add("oculto");
    if (el.aboutVersao) el.aboutVersao.textContent = versao || "?";
  }

  function fecharAbout() {
    if (el.painelAbout) el.painelAbout.classList.add("oculto");
    if (el.mensagens) el.mensagens.classList.remove("oculto");
  }

  function esconderPaineis() {
    if (el.painelHistorico) el.painelHistorico.classList.add("oculto");
    if (el.painelAbout) el.painelAbout.classList.add("oculto");
    if (el.painelAlteracoes) el.painelAlteracoes.classList.add("oculto");
    // Garante o chat visível: sem isto, alternar de aba deixava a área de
    // mensagens oculta e a tela ficava vazia.
    if (el.mensagens) el.mensagens.classList.remove("oculto");
  }

  // Última lista de microfones recebida, para recriar o select ao trocar idioma.
  var microfonesCache = { dispositivos: [], selecionado: "", suportado: true };
  var microfonesCarregados = false;

  // Preenche a lista de microfones no painel de configuração.
  function atualizarMicrofones(dispositivos, selecionado, suportado) {
    microfonesCarregados = true;
    microfonesCache = {
      dispositivos: dispositivos || [],
      selecionado: selecionado,
      suportado: suportado !== false,
    };
    if (!el.microfone) {
      return;
    }
    var lista = dispositivos || [];
    el.microfone.innerHTML = "";
    if (!suportado) {
      var indisponivel = document.createElement("option");
      indisponivel.value = "";
      indisponivel.textContent = _t("audioWindowsOnly");
      el.microfone.appendChild(indisponivel);
      return;
    }
    // Opção "padrão do sistema" (valor vazio = microfone padrão do Windows).
    var padrao = document.createElement("option");
    padrao.value = "";
    padrao.textContent = _t("audioDefaultMic");
    el.microfone.appendChild(padrao);
    if (lista.length === 0) {
      var vazio = document.createElement("option");
      vazio.value = "";
      vazio.textContent = _t("audioNoDevices");
      vazio.disabled = true;
      el.microfone.appendChild(vazio);
      return;
    }
    for (var i = 0; i < lista.length; i++) {
      var opcao = document.createElement("option");
      opcao.value = String(lista[i].indice);
      opcao.textContent = lista[i].nome;
      el.microfone.appendChild(opcao);
    }
    var escolhido = selecionado === undefined || selecionado === null ? "" : String(selecionado);
    var existe = false;
    for (var j = 0; j < el.microfone.options.length; j++) {
      if (el.microfone.options[j].value === escolhido) {
        existe = true;
        break;
      }
    }
    el.microfone.value = existe ? escolhido : "";
  }

  // Atualiza o botão do microfone conforme o estado do ditado.
  function definirEstadoDitado(estado) {
    ditadoGravando = estado === "gravando";
    if (!el.btnAudio) {
      return;
    }
    el.btnAudio.classList.toggle("gravando", ditadoGravando);
    el.btnAudio.disabled = estado === "transcrevendo" || estado === "preparando";
    el.btnAudio.title =
      estado === "gravando"
        ? _t("audioRecording")
        : estado === "transcrevendo"
        ? _t("audioTranscribing")
        : estado === "preparando"
        ? _t("audioPreparing")
        : _t("audioButton");
  }

  // Insere o texto transcrito no campo de mensagem, pronto para revisar/enviar.
  function inserirTextoDitado(texto) {
    var limpo = String(texto || "").trim();
    if (!limpo) {
      return;
    }
    esconderPaineis();
    var atual = el.entrada.value;
    var separador = atual && !/\s$/.test(atual) ? " " : "";
    el.entrada.value = atual + separador + limpo;
    el.entrada.focus();
    el.entrada.selectionStart = el.entrada.selectionEnd = el.entrada.value.length;
    el.entrada.dispatchEvent(new Event("input"));
  }

  // ----------------------- Configuração ----------------------- //

  function atualizarListaModelos(tipo, modeloAtual) {
    el.modeloSelect.innerHTML = "";
    const lista = (modelosAtuais[tipo] || []).slice();

    // Mantém o modelo atual mesmo que não esteja na lista do provedor
    // (ex.: modelo definido em um perfil salvo).
    if (modeloAtual && lista.indexOf(modeloAtual) === -1) {
      lista.unshift(modeloAtual);
    }

    lista.forEach(function (m) {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = m;
      el.modeloSelect.appendChild(opt);
    });

    // Pré-seleciona o modelo atual.
    if (modeloAtual && lista.indexOf(modeloAtual) !== -1) {
      el.modeloSelect.value = modeloAtual;
    } else {
      el.modeloSelect.selectedIndex = 0;
    }

    el.baseUrl.placeholder = BASE_PADRAO[tipo]
      ? _t("modelBaseUrlPlaceholder") + BASE_PADRAO[tipo]
      : _t("modelBaseUrlPlaceholderRequired");

    atualizarLinkChave(tipo);
    atualizarTravaTemperatura(el.modeloSelect.value);
  }

  // Modelos de raciocínio (GPT-5, o1/o3/o4) só aceitam temperatura 1.
  function modeloExigeTemperaturaPadrao(modelo) {
    var m = String(modelo || "").trim().toLowerCase();
    return /^(o1|o3|o4)(-|$)/.test(m) || /^gpt-5(\.|-|$)/.test(m);
  }

  // Trava o slider em 1 quando o modelo não aceita outra temperatura.
  function atualizarTravaTemperatura(modelo) {
    if (!el.temp) {
      return;
    }
    var travado = modeloExigeTemperaturaPadrao(modelo);
    if (travado) {
      el.temp.value = "1";
      el.tempValor.textContent = "1";
    }
    el.temp.disabled = travado;
    if (el.tempAviso) {
      el.tempAviso.textContent = travado ? _t("temperatureFixed") : "";
      el.tempAviso.classList.toggle("oculto", !travado);
    }
  }

  // Estado do botão Salvar enquanto o provedor é validado no backend.
  function definirValidando(ativo) {
    if (el.btnSalvar) {
      el.btnSalvar.disabled = ativo;
    }
    if (el.validacao) {
      el.validacao.classList.remove("cfg-validacao-erro");
      el.validacao.textContent = ativo ? _t("configValidating") : "";
      el.validacao.classList.toggle("oculto", !ativo);
    }
  }

  // Mostra/oculta o link para criar a chave de API conforme o provedor.
  function atualizarLinkChave(tipo) {
    const url = LINK_CHAVE[tipo] || "";
    if (url) {
      el.linkChave.dataset.url = url;
      el.linkChave.classList.remove("oculto");
    } else {
      el.linkChave.dataset.url = "";
      el.linkChave.classList.add("oculto");
    }
  }

  // Retorna o modelo escolhido no select.
  function modeloSelecionado() {
    return el.modeloSelect.value;
  }

  // Mostra o projeto dono da URL de pré-visualização e desabilita o campo
  // quando não há projeto aberto (a URL é gravada por projeto, não globalmente).
  function aplicarContextoProjetoPrevia(projeto) {
    if (configAtual) {
      configAtual.projeto = projeto || "";
    }
    if (el.previaUrlProjeto) {
      el.previaUrlProjeto.textContent = projeto ? " \u2014 " + projeto : "";
    }
    if (el.previaUrl) {
      el.previaUrl.disabled = !projeto;
      el.previaUrl.title = projeto ? "" : _t("configPreviewUrlNoProject");
    }
    // As regras do projeto só fazem sentido com uma pasta aberta.
    if (el.regrasProjeto) {
      el.regrasProjeto.disabled = !projeto;
      el.regrasProjeto.title = projeto ? "" : _t("configRulesNoProject");
    }
    if (el.regrasProjetoNome) {
      el.regrasProjetoNome.textContent = projeto ? " \u2014 " + projeto : "";
    }
  }

  // Alterna entre as abas de modelo/provedor, demais configurações e regras.
  function selecionarAbaConfig(qual) {
    var abas = [
      ["modelo", el.abaModelo, el.grupoModelo],
      ["geral", el.abaGeral, el.grupoGeral],
      ["regras", el.abaRegras, el.grupoRegras],
    ];
    abas.forEach(function (item) {
      var ativa = item[0] === qual;
      if (item[1]) {
        item[1].classList.toggle("ativa", ativa);
        item[1].setAttribute("aria-selected", ativa ? "true" : "false");
      }
      if (item[2]) {
        item[2].classList.toggle("oculto", !ativa);
      }
    });
    // Cada aba começa no topo; sem isto a rolagem da aba anterior fica.
    if (el.painelConfig) {
      el.painelConfig.scrollTop = 0;
    }
  }

  function abrirConfig() {
    // Fecha histórico/sobre/alterações e devolve o chat ao estado normal,
    // evitando que a tela fique com a área de mensagens oculta.
    esconderPaineis();
    perfilEmEdicao = "";
    definirValidando(false);
    selecionarAbaConfig("modelo");
    if (el.cfgEditando) {
      el.cfgEditando.textContent = "";
      el.cfgEditando.classList.add("oculto");
    }
    el.provider.value = configAtual.providerType || "openai";
    el.baseUrl.value = configAtual.baseUrl || "";
    el.apiKey.value = "";
    el.temp.value = configAtual.temperature != null ? configAtual.temperature : 0.7;
    el.tempValor.textContent = el.temp.value;
    el.system.value = configAtual.systemPrompt || "";
    el.aplicarAuto.checked = configAtual.aplicarAutomaticamente !== false;
    if (el.previaAuto) {
      el.previaAuto.checked = configAtual.previaAutomatica !== false;
    }
    if (el.previaUrl) {
      el.previaUrl.value = configAtual.previaUrl || "";
    }
    aplicarContextoProjetoPrevia(configAtual.projeto || "");
    if (el.execAuto) {
      el.execAuto.checked = configAtual.executarComandosAutomaticamente === true;
    }
    if (el.regrasGlobais) {
      el.regrasGlobais.value = configAtual.regrasGlobais || "";
    }
    if (el.regrasProjeto) {
      el.regrasProjeto.value = configAtual.regrasProjeto || "";
    }
    if (el.microfone) {
      el.microfone.value = configAtual.microfone || "";
    }
    if (el.audioModelo) {
      el.audioModelo.value = configAtual.audioModel || "";
    }
    el.statusChave.textContent = configAtual.chaveDefinida
      ? _t("configApiKeyStatusSaved")
      : "";
    atualizarListaModelos(el.provider.value, configAtual.model || "");
    atualizarAvisoAudio(el.provider.value);
    el.painelConfig.classList.remove("oculto");
  }

  function fecharConfig() {
    perfilEmEdicao = "";
    if (el.cfgEditando) {
      el.cfgEditando.textContent = "";
      el.cfgEditando.classList.add("oculto");
    }
    el.painelConfig.classList.add("oculto");
  }

  function salvarConfig() {
    const dados = {
      providerType: el.provider.value,
      model: modeloSelecionado(),
      baseUrl: el.baseUrl.value.trim(),
      apiKey: el.apiKey.value,
      temperature: parseFloat(el.temp.value),
      systemPrompt: el.system.value,
      aplicarAutomaticamente: el.aplicarAuto.checked,
      previaAutomatica: el.previaAuto ? el.previaAuto.checked : true,
      previaUrl: el.previaUrl ? el.previaUrl.value.trim() : "",
      executarComandosAutomaticamente: el.execAuto ? el.execAuto.checked : false,
      regrasGlobais: el.regrasGlobais ? el.regrasGlobais.value : "",
      regrasProjeto: el.regrasProjeto ? el.regrasProjeto.value : "",
      microfone: el.microfone ? el.microfone.value : "",
      audioModel: el.audioModelo ? el.audioModelo.value.trim() : "",
      // Se veio da edição de um modelo salvo, substitui a entrada antiga.
      perfilId: perfilEmEdicao,
    };
    vscode.postMessage({ tipo: "salvarConfig", dados: dados });
    perfilEmEdicao = "";
    // O backend valida o provedor antes de confirmar; o painel fecha ao
    // receber "configValidada" com sucesso ou mostra o erro inline.
    definirValidando(true);
  }

  // Nome traduzido do provedor.
  function nomeDoProvider(tipo) {
    var nomes = {
      openai: _t("providerOpenai"),
      anthropic: _t("providerAnthropic"),
      deepseek: _t("providerDeepseek"),
      groq: _t("providerGroq"),
      kimi: _t("providerKimi"),
      xai: _t("providerXai"),
      mistral: _t("providerMistral"),
      gemini: _t("providerGemini"),
      openrouter: _t("providerOpenRouter"),
      ollama: _t("providerOllama"),
      "openai-compativel": _t("providerCompativel"),
    };
    return nomes[tipo] || tipo;
  }

  // Mostra, na seção de áudio, que o provedor escolhido não transcreve voz.
  function atualizarAvisoAudio(tipo) {
    if (!el.audioAviso) {
      return;
    }
    // Provedores que oferecem /audio/transcriptions.
    var suportado =
      tipo === "openai" ||
      tipo === "openai-compativel" ||
      tipo === "groq" ||
      tipo === "mistral";
    if (suportado) {
      el.audioAviso.textContent = "";
      el.audioAviso.classList.add("oculto");
      return;
    }
    el.audioAviso.textContent = _t("audioProviderUnsupported", nomeDoProvider(tipo));
    el.audioAviso.classList.remove("oculto");
  }

  function atualizarBarraStatus() {
    // Exibe apenas o nome do modelo para caber na largura do painel.
    var tipo = configAtual.providerType || "openai";
    var modelo = configAtual.model || _t("errorNoModel");
    el.statusModelo.textContent = modelo;
    el.statusModelo.title = nomeDoProvider(tipo) + " \u00b7 " + modelo;
  }

  // Modelos salvos (combinações provedor + modelo + URL base).
  var perfisAtuais = [];
  // Id do modelo salvo que está sendo editado na configuração (vazio = novo).
  var perfilEmEdicao = "";

  // Rótulo exibido nos seletores de modelos salvos.
  function rotuloPerfil(item) {
    var rotulo = nomeDoProvider(item.providerType) + " \u00b7 " + item.model;
    if (item.baseUrl) {
      rotulo +=
        " \u00b7 " + item.baseUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "");
    }
    return rotulo;
  }

  // Preenche um <select> de modelos salvos e seleciona o modelo ativo.
  // Com somenteModelo, exibe apenas o nome do modelo (usado no chat).
  function preencherSelectPerfis(select, lista, ativoId, somenteModelo) {
    if (!select) {
      return;
    }
    select.innerHTML = "";
    var vazio = document.createElement("option");
    vazio.value = "";
    vazio.textContent = lista.length ? _t("profileChoose") : _t("profileEmpty");
    select.appendChild(vazio);
    for (var i = 0; i < lista.length; i++) {
      var item = lista[i];
      if (!item || !item.id) {
        continue;
      }
      var opcao = document.createElement("option");
      opcao.value = item.id;
      opcao.textContent = somenteModelo ? item.model : rotuloPerfil(item);
      // O rótulo completo continua disponível ao passar o mouse.
      opcao.title = rotuloPerfil(item);
      select.appendChild(opcao);
    }
    select.value = ativoId || "";
  }

  // Perfil salvo correspondente ao id informado.
  function acharPerfil(id) {
    for (var i = 0; i < perfisAtuais.length; i++) {
      if (perfisAtuais[i] && perfisAtuais[i].id === id) {
        return perfisAtuais[i];
      }
    }
    return null;
  }

  // Habilita editar/excluir somente quando há um modelo salvo escolhido.
  function atualizarBotoesPerfilChat() {
    var ativo = !!(el.chatPerfil && el.chatPerfil.value);
    if (el.btnEditarPerfilChat) {
      el.btnEditarPerfilChat.disabled = !ativo;
    }
    if (el.btnExcluirPerfilChat) {
      el.btnExcluirPerfilChat.disabled = !ativo;
    }
  }

  // Abre a configuração preenchida com um modelo salvo para editar.
  function editarPerfilDoChat() {
    var perfil = acharPerfil(el.chatPerfil ? el.chatPerfil.value : "");
    if (!perfil) {
      return;
    }
    abrirConfig();
    el.provider.value = perfil.providerType;
    atualizarListaModelos(perfil.providerType, perfil.model);
    el.baseUrl.value = perfil.baseUrl || "";
    atualizarAvisoAudio(perfil.providerType);
    perfilEmEdicao = perfil.id;
    if (el.cfgEditando) {
      el.cfgEditando.textContent = _t("profileEditing", rotuloPerfil(perfil));
      el.cfgEditando.classList.remove("oculto");
    }
    if (el.perfil) {
      el.perfil.value = perfil.id;
    }
    if (el.btnExcluirPerfil) {
      el.btnExcluirPerfil.disabled = false;
    }
  }

  // Preenche a lista de modelos salvos (provedor + modelo + URL base).
  function atualizarPerfis(perfis, ativoId) {
    perfisAtuais = perfis || [];
    preencherSelectPerfis(el.perfil, perfisAtuais, ativoId);
    preencherSelectPerfis(el.chatPerfil, perfisAtuais, ativoId, true);
    if (el.btnExcluirPerfil) {
      el.btnExcluirPerfil.disabled = !el.perfil || !el.perfil.value;
    }
    atualizarBotoesPerfilChat();
  }

  /**
   * Recria todos os textos gerados por JavaScript (selects, avisos, barra de
   * status, boas-vindas) depois que o idioma muda; aplicarI18n() só cobre os
   * elementos marcados com data-i18n.
   */
  function reaplicarTextosDinamicos() {
    // Modelos salvos, preservando o item escolhido em cada select.
    var perfilConfig = el.perfil ? el.perfil.value : "";
    var perfilChat = el.chatPerfil ? el.chatPerfil.value : "";
    preencherSelectPerfis(el.perfil, perfisAtuais, perfilConfig);
    preencherSelectPerfis(el.chatPerfil, perfisAtuais, perfilChat, true);
    if (el.btnExcluirPerfil) {
      el.btnExcluirPerfil.disabled = !perfilConfig;
    }
    atualizarBotoesPerfilChat();

    // Provedor, modelos e aviso de transcrição.
    if (el.provider) {
      var modeloAtual = el.modeloSelect ? el.modeloSelect.value : "";
      atualizarListaModelos(el.provider.value, modeloAtual);
      atualizarAvisoAudio(el.provider.value);
    }
    atualizarBarraStatus();
    if (el.statusChave) {
      el.statusChave.textContent = configAtual.chaveDefinida
        ? _t("configApiKeyStatusSaved")
        : "";
    }
    if (el.previaUrl) {
      el.previaUrl.title = configAtual.projeto ? "" : _t("configPreviewUrlNoProject");
    }

    // Aviso de modelo salvo em edição.
    if (el.cfgEditando && perfilEmEdicao) {
      var emEdicao = acharPerfil(perfilEmEdicao);
      if (emEdicao) {
        el.cfgEditando.textContent = _t("profileEditing", rotuloPerfil(emEdicao));
      }
    }

    // Microfones e título do botão de ditado.
    if (microfonesCarregados) {
      atualizarMicrofones(
        microfonesCache.dispositivos,
        microfonesCache.selecionado,
        microfonesCache.suportado
      );
    }
    if (!ditadoGravando) {
      definirEstadoDitado("ocioso");
    }

    // Papéis das mensagens já exibidas e botões de copiar dos blocos de código.
    el.mensagens.querySelectorAll(".papel[data-i18n-papel]").forEach(function (papel) {
      papel.textContent = _t(papel.getAttribute("data-i18n-papel"));
    });
    el.mensagens.querySelectorAll(".btn-copiar").forEach(function (btn) {
      btn.textContent = _t("wvCopiar");
    });

    // Bloco de boas-vindas (chat vazio).
    var bv = el.mensagens.querySelector(".boas-vindas");
    if (bv) {
      bv.innerHTML =
        "<h3>" + _t("chatWelcomeTitle") + "</h3><p>" + _t("chatWelcomeText1") +
        "</p><p>" + _t("chatWelcomeText2") + "</p>";
    }

    // Painel de alterações da sessão e botões de reverter nos cards.
    renderAlteracoes(alteracoesSessao);
    el.mensagens.querySelectorAll(".btn-reverter-alteracao").forEach(function (btn) {
      btn.textContent = "\u21A9 " + _t("changesRevert");
    });
    el.mensagens.querySelectorAll(".proposta-status[data-status-chave]").forEach(function (st) {
      st.textContent = _t(st.getAttribute("data-status-chave"));
    });

    // Lista do histórico, se já foi carregada.
    if (el.listaHistorico && conversasCache.length) {
      renderHistorico(conversasCache);
    }
  }

  // ----------------------- Eventos ----------------------- //

  el.btnEnviar.addEventListener("click", enviar);
  el.btnParar.addEventListener("click", function () {
    vscode.postMessage({ tipo: "parar" });
  });

  if (el.btnPrevia) {
    el.btnPrevia.addEventListener("click", function () {
      vscode.postMessage({ tipo: "abrirPrevia" });
    });
  }

  el.entrada.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  });

  if (el.abaModelo) {
    el.abaModelo.addEventListener("click", function () {
      selecionarAbaConfig("modelo");
    });
  }
  if (el.abaGeral) {
    el.abaGeral.addEventListener("click", function () {
      selecionarAbaConfig("geral");
    });
  }
  if (el.abaRegras) {
    el.abaRegras.addEventListener("click", function () {
      selecionarAbaConfig("regras");
    });
  }

  el.provider.addEventListener("change", function () {
    atualizarListaModelos(el.provider.value, "");
    atualizarAvisoAudio(el.provider.value);
  });

  if (el.modeloSelect) {
    el.modeloSelect.addEventListener("change", function () {
      atualizarTravaTemperatura(el.modeloSelect.value);
    });
  }

  // Modelos salvos: aplicar ao escolher e permitir excluir o selecionado.
  if (el.perfil) {
    el.perfil.addEventListener("change", function () {
      // Trocar o modelo salvo na configuração encerra a edição em andamento.
      perfilEmEdicao = "";
      if (el.cfgEditando) {
        el.cfgEditando.textContent = "";
        el.cfgEditando.classList.add("oculto");
      }
      if (el.btnExcluirPerfil) {
        el.btnExcluirPerfil.disabled = !el.perfil.value;
      }
      if (el.perfil.value) {
        vscode.postMessage({ tipo: "aplicarPerfil", id: el.perfil.value });
      }
    });
  }
  if (el.btnExcluirPerfil) {
    el.btnExcluirPerfil.addEventListener("click", function (e) {
      e.preventDefault();
      if (el.perfil && el.perfil.value) {
        vscode.postMessage({ tipo: "excluirPerfil", id: el.perfil.value });
      }
    });
  }

  // Barra do chat: escolher, editar e excluir um modelo salvo.
  if (el.chatPerfil) {
    el.chatPerfil.addEventListener("change", function () {
      atualizarBotoesPerfilChat();
      if (el.chatPerfil.value) {
        vscode.postMessage({ tipo: "aplicarPerfil", id: el.chatPerfil.value });
      }
    });
  }
  if (el.btnEditarPerfilChat) {
    el.btnEditarPerfilChat.addEventListener("click", function (e) {
      e.preventDefault();
      editarPerfilDoChat();
    });
  }
  if (el.btnExcluirPerfilChat) {
    el.btnExcluirPerfilChat.addEventListener("click", function (e) {
      e.preventDefault();
      if (el.chatPerfil && el.chatPerfil.value) {
        vscode.postMessage({ tipo: "excluirPerfil", id: el.chatPerfil.value });
      }
    });
  }
  el.linkChave.addEventListener("click", function (e) {
    e.preventDefault();
    const url = el.linkChave.dataset.url;
    if (url) {
      vscode.postMessage({ tipo: "abrirLink", url: url });
    }
  });
  el.linkSobre.addEventListener("click", function (e) {
    e.preventDefault();
    const url = el.linkSobre.dataset.url;
    if (url) {
      vscode.postMessage({ tipo: "abrirLink", url: url });
    }
  });
  if (el.propaganda) {
    el.propaganda.addEventListener("click", function (e) {
      e.preventDefault();
      const url = el.propaganda.dataset.url;
      if (url) {
        vscode.postMessage({ tipo: "abrirLink", url: url });
      }
    });
  }
  el.temp.addEventListener("input", function () {
    el.tempValor.textContent = el.temp.value;
  });
  el.btnSalvar.addEventListener("click", salvarConfig);
  el.btnCancelar.addEventListener("click", fecharConfig);
  if (el.btnAtualizarModelos) {
    el.btnAtualizarModelos.addEventListener("click", function () {
      vscode.postMessage({ tipo: "atualizarModelos" });
      // Efeito visual de giro
      el.btnAtualizarModelos.classList.add("girando");
      setTimeout(function () {
        el.btnAtualizarModelos.classList.remove("girando");
      }, 300);
    });
  }
  el.chkAgente.addEventListener("change", function () {
    vscode.postMessage({ tipo: "alternarModoAgente", valor: el.chkAgente.checked });
  });
  if (el.selIdioma) {
    el.selIdioma.addEventListener("change", function () {
      vscode.postMessage({ tipo: "alterarIdioma", idioma: el.selIdioma.value });
    });
  }

  // Histórico
  if (el.btnHistorico) {
    el.btnHistorico.addEventListener("click", function () {
      vscode.postMessage({ tipo: "carregarHistorico" });
    });
  }

  // Alterações da sessão (reverter)
  if (el.btnAlteracoes) {
    el.btnAlteracoes.addEventListener("click", abrirAlteracoes);
  }
  if (el.btnFecharAlteracoes) {
    el.btnFecharAlteracoes.addEventListener("click", fecharAlteracoes);
  }
  if (el.btnReverterTudo) {
    el.btnReverterTudo.addEventListener("click", function () {
      if (confirm(_t("changesRevertAllConfirm"))) {
        vscode.postMessage({ tipo: "reverterTodasAlteracoes" });
      }
    });
  }

  // Áudio — ditado por IA: grava pelo Windows e transcreve pelo provedor.
  if (el.btnAudio) {
    el.btnAudio.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (ditadoGravando) {
        vscode.postMessage({ tipo: "pararDitado" });
      } else {
        el.entrada.focus();
        vscode.postMessage({ tipo: "iniciarDitado" });
      }
    });
  }
  if (el.btnAtualizarMicrofones) {
    el.btnAtualizarMicrofones.addEventListener("click", function () {
      vscode.postMessage({ tipo: "listarMicrofones" });
    });
  }
  if (el.btnFecharHistorico) {
    el.btnFecharHistorico.addEventListener("click", fecharHistorico);
  }
  if (el.btnApagarHistorico) {
    el.btnApagarHistorico.addEventListener("click", function () {
      if (confirm(_t("historyDeleteConfirm"))) {
        vscode.postMessage({ tipo: "apagarHistorico" });
      }
    });
  }

  // About
  if (el.btnAbout) {
    el.btnAbout.addEventListener("click", function () {
      vscode.postMessage({ tipo: "carregarAbout" });
    });
  }
  if (el.btnFecharAbout) {
    el.btnFecharAbout.addEventListener("click", fecharAbout);
  }
  if (el.btnFecharConfig) {
    el.btnFecharConfig.addEventListener("click", fecharConfig);
  }

  // Links no painel about
  document.addEventListener("click", function (e) {
    var link = e.target.closest("[data-url]");
    if (link) {
      e.preventDefault();
      vscode.postMessage({ tipo: "abrirLink", url: link.dataset.url });
    }
  });

  // ----------------------- Mensagens do backend ----------------------- //

  window.addEventListener("message", function (evento) {
    const msg = evento.data;
    switch (msg.tipo) {
      case "config":
        configAtual = msg.dados;
        i18n = msg.dados.i18n || {};
        modelosAtuais = msg.dados.modelos || {};
        el.chkAgente.checked = !!msg.dados.modoAgente;
        if (el.selIdioma && msg.dados.idioma) {
          el.selIdioma.value = msg.dados.idioma;
        }
        if (el.audioModelo) {
          el.audioModelo.value = msg.dados.audioModel || "";
        }
        if (el.microfone && msg.dados.microfone) {
          el.microfone.value = msg.dados.microfone;
        }
        aplicarI18n();
        atualizarBarraStatus();
        atualizarPerfis(msg.dados.perfis || [], msg.dados.perfilAtivoId || "");
        atualizarAvisoAudio(msg.dados.providerType || "openai");
        aplicarContextoProjetoPrevia(msg.dados.projeto || "");
        // Se a configuração está aberta (ex.: ao aplicar um modelo salvo),
        // reflete provedor/modelo/URL sem apagar a chave digitada.
        if (el.painelConfig && !el.painelConfig.classList.contains("oculto")) {
          el.provider.value = msg.dados.providerType || "openai";
          el.baseUrl.value = msg.dados.baseUrl || "";
          atualizarListaModelos(el.provider.value, msg.dados.model || "");
          // A URL de pré-visualização é lida das configurações do projeto.
          if (el.previaUrl) {
            el.previaUrl.value = msg.dados.previaUrl || "";
          }
          if (el.regrasGlobais) {
            el.regrasGlobais.value = msg.dados.regrasGlobais || "";
          }
          if (el.regrasProjeto) {
            el.regrasProjeto.value = msg.dados.regrasProjeto || "";
          }
        }
        break;

      case "acao":
        mostrarAcao(msg.texto || "");
        break;

      case "aviso":
        // Aviso pontual (ex.: pré-visualização indisponível) sem alterar o estado da tarefa.
        mostrarAcao(msg.texto || "");
        break;

      case "comandoResultado":
        criarBolhaComando(msg.comando || "", msg.ok !== false, msg.saida || "");
        break;

      case "pedidoExecucao":
        mostrarPedidoExecucao(msg);
        break;

      case "mensagemUsuario": {
        var alvoUsuario = criarBolha("wvYou", "usuario");
        alvoUsuario.innerHTML = renderInline(msg.texto || "");
        break;
      }

      case "mensagemNaFila":
        criarBolhaNaFila(msg.id, msg.texto || "");
        break;

      case "filaIniciada":
        marcarFilaIniciada(msg.id);
        break;

      case "filaItemCancelado":
        marcarFilaCancelada(msg.id);
        break;

      case "proposta":
        mostrarProposta(msg);
        break;

      case "propostaAplicada":
        marcarPropostaAplicada(msg.id, msg.caminho, msg.alteracaoId);
        break;

      case "alteracoes":
        renderAlteracoes(msg.itens || []);
        break;

      case "alteracoesRevertidas":
        marcarAlteracoesRevertidas(msg.ids || []);
        break;

      case "abrirConfiguracoes":
        esconderPaineis();
        abrirConfig();
        break;

      case "limparTela":
        fecharHistorico();
        fecharAbout();
        bolhasFila = {};
        el.mensagens.innerHTML =
          '<div class="boas-vindas"><h3>' + _t("chatWelcomeTitle") + '</h3><p>' + _t("chatWelcomeText1") + '</p><p>' + _t("chatWelcomeText2") + '</p></div>';
        break;

      case "inicioTarefa":
        definirGerando(true);
        break;

      case "inicioResposta":
        textoAtual = "";
        bolhaAtual = criarBolha("appName", "assistente");
        bolhaAtual.classList.add("cursor-digitando");
        break;

      case "pedaco":
        if (bolhaAtual) {
          textoAtual += msg.texto;
          bolhaAtual.innerHTML = renderMarkdown(textoLimpoParaExibir(textoAtual));
          rolarParaBaixo();
        }
        break;

      case "fimResposta":
        if (bolhaAtual) {
          bolhaAtual.classList.remove("cursor-digitando");
          // Renderização final: garante que nenhum bloco de ação sobrou na tela
          // (mesmo que o streaming tenha terminado no meio de um bloco).
          bolhaAtual.innerHTML = renderMarkdown(textoLimpoParaExibir(textoAtual));
          if (msg.interrompido) {
            const aviso = document.createElement("div");
            aviso.className = "papel";
            aviso.textContent = _t("generationInterrupted");
            bolhaAtual.appendChild(aviso);
          }
          adicionarBotoesCopia(bolhaAtual);
        }
        bolhaAtual = null;
        break;

      case "fimTarefa":
        finalizarPedidosExecucao();
        definirGerando(false);
        el.entrada.focus();
        break;

      case "erro":
        definirGerando(false);
        bolhaAtual = null;
        var bolhaErro = criarBolha("diagError", "erro");
        bolhaErro.innerHTML = renderInline(msg.texto || _t("errorIaUnknown"));
        break;

      case "configValidada":
        definirValidando(false);
        if (msg.ok) {
          fecharConfig();
        } else if (el.validacao) {
          el.validacao.textContent = _t("configValidationFailed", msg.texto || "");
          el.validacao.classList.add("cfg-validacao-erro");
          el.validacao.classList.remove("oculto");
        }
        break;

      case "info":
        el.statusModelo.textContent = msg.texto;
        setTimeout(atualizarBarraStatus, 2500);
        break;

      case "modelosAtualizados":
        modelosAtuais = msg.modelos || {};
        atualizarListaModelos(el.provider.value, configAtual.model || "");
        break;

      case "microfones":
        atualizarMicrofones(msg.dispositivos || [], msg.selecionado, msg.capturaDisponivel);
        break;

      case "ditadoEstado":
        definirEstadoDitado(msg.estado);
        break;

      case "ditadoTexto":
        inserirTextoDitado(msg.texto || "");
        break;

      case "idiomaAlterado":
        i18n = msg.i18n || {};
        if (el.selIdioma) el.selIdioma.value = msg.idioma || "pt";
        // Atualiza o system prompt com o padrão traduzido
        if (msg.systemPromptPadrao && configAtual) {
          configAtual.systemPrompt = msg.systemPromptPadrao;
          el.system.value = msg.systemPromptPadrao;
        }
        // Ajusta idioma/direção do documento (RTL para árabe)
        if (msg.langHtml) document.documentElement.lang = msg.langHtml;
        document.documentElement.dir = msg.rtl ? "rtl" : "ltr";
        aplicarI18n();
        // Textos criados por JS (selects, avisos, status) não têm data-i18n.
        reaplicarTextosDinamicos();
        break;

      case "historicoCarregado":
        renderHistorico(msg.conversas);
        abrirHistorico();
        break;

      case "carregarConversa":
        // Carrega as mensagens de uma conversa no chat
        limparBoasVindas();
        el.mensagens.innerHTML = "";
        var msgs = msg.mensagens || [];
        for (var i = 0; i < msgs.length; i++) {
          var m = msgs[i];
          var bolha = document.createElement("div");
          bolha.className = "bolha " + (m.role === "user" ? "usuario" : "assistente");
          var cab = document.createElement("div");
          cab.className = "papel";
          cab.setAttribute("data-i18n-papel", m.role === "user" ? "wvYou" : "appName");
          cab.textContent = m.role === "user" ? _t("wvYou") : _t("appName");
          var conteudo = document.createElement("div");
          conteudo.className = "conteudo";
          conteudo.innerHTML = renderMarkdown(textoLimpoParaExibir(m.content));
          bolha.appendChild(cab);
          bolha.appendChild(conteudo);
          el.mensagens.appendChild(bolha);
        }
        fecharHistorico();
        fecharAbout();
        rolarParaBaixo();
        break;

      case "mostrarAbout":
        abrirAbout(msg.versao || "—");
        // Carrega a versão se já tiver no config
        if (configAtual && configAtual.versao) {
          if (el.aboutVersao) el.aboutVersao.textContent = configAtual.versao;
        }
        break;

      case "audioTranscrito":
        el.entrada.value = (el.entrada.value + " " + (msg.texto || "")).trim();
        break;

      case "atualizarUltimaResposta": {
        // Substitui o conteúdo da última bolha do assistente (usado quando o
        // agente aplicou uma alteração via fallback markdown: o texto cru com
        // o código inteiro já foi mostrado durante o streaming, aqui trocamos
        // pela versão sem os blocos de código, já que o card de proposta
        // acima mostra a mudança de forma resumida).
        var bolhas = el.mensagens.querySelectorAll(".bolha.assistente .conteudo");
        var ultimaBolha = bolhas.length > 0 ? bolhas[bolhas.length - 1] : null;
        if (ultimaBolha) {
          ultimaBolha.innerHTML = renderMarkdown(textoLimpoParaExibir(msg.texto || ""));
          adicionarBotoesCopia(ultimaBolha);
        }
        break;
      }
    }
  });

  // Inicialização.
  vscode.postMessage({ tipo: "webviewPronto" });
})();