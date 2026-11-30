import * as vscode from "vscode";
import { spawn } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import {
  ChatMessage,
  ProviderType,
  streamChat,
  urlBasePadrao,
  exigeChave,
  temperaturaEfetiva,
} from "./providers";
import {
  Acao,
  anexarMensagemHistorico,
  aplicarEscrita,
  contextoEditor,
  executarAcaoLeitura,
  extrairAcoes,
  extrairAcoesMarkdown,
  lerConteudoAtual,
  lerHistoricoSalvo,
  lerUltimaConversa,
  carregarConversa,
  apagarHistorico,
  promptAgente,
  normalizarAcoesXml,
  removerBlocosAcao,
  restaurarArquivo,
  PreviaAoVivo,
  ConversaHistorico,
  ResultadoAcao,
} from "./agente";
import {
  t,
  traducoesWebview,
  idiomaAtivo,
  definirIdioma,
  normalizarIdioma,
  codigoLangHtml,
  idiomaRtl,
  IDIOMAS,
} from "./i18n";
import { cacheCompleto, atualizarModelosProvider } from "./modelos";
import {
  abrirPreviaDeArquivo,
  abrirUrlNoNavegador,
  detectarPreviaDoProjeto,
} from "./previaServidor";
import {
  providerSuportaTranscricao,
  capturaDisponivel,
  listarMicrofones,
  iniciarGravacao,
  finalizarGravacao,
  transcreverAudio,
  codigoTranscricao,
  Gravacao,
} from "./ditado";
import {
  PerfilIa,
  lerPerfis,
  registrarPerfil,
  excluirPerfil,
  identidadePerfil,
} from "./perfis";
import { RegistroAlteracoes } from "./alteracoes";
import {
  lerRegrasGlobais,
  lerRegrasProjeto,
  salvarRegrasGlobais,
  salvarRegrasProjeto,
  montarRegrasParaPrompt,
} from "./regras";

interface ConfiguracaoAtual {
  providerType: ProviderType;
  model: string;
  baseUrl: string;
  temperature: number;
  systemPrompt: string;
  regrasGlobais: string;
  regrasProjeto: string;
  modoAgente: boolean;
  aplicarAutomaticamente: boolean;
  previaAutomatica: boolean;
  previaUrl: string;
  executarComandosAutomaticamente: boolean;
  chaveDefinida: boolean;
  microfone: string;
  audioModel: string;
  perfis: PerfilIa[];
  perfilAtivoId: string;
}

let _canalDebugAgente: vscode.OutputChannel | undefined;
const TIMEOUT_COMANDO_SEGUNDOS = 300;
const LIMITE_SAIDA_COMANDO = 20_000;

/** Chaves i18n das descrições curtas dos projetos exibidos na página Sobre. */
type ChaveProjeto =
  | "projEnsaiaDesc"
  | "projQrmobDesc"
  | "projSportsmanagerDesc"
  | "projAipromptsDesc"
  | "projSonoraDesc"
  | "projEllymeetDesc"
  | "projCupidinDesc"
  | "projCodesaiDesc"
  | "projAskmybaseDesc"
  | "projPlanosDesc";

/**
 * Portfólio da Microed Sistemas, espelhando a seção "Nossos Sites e
 * Plataformas" do projeto microed-site.
 */
const PROJETOS_MARKETING: { nome: string; url: string; chave: ChaveProjeto }[] = [
  { nome: "ensaIA", url: "https://ensaia.app.br", chave: "projEnsaiaDesc" },
  { nome: "QRMob", url: "https://qrmob.com.br", chave: "projQrmobDesc" },
  { nome: "SportsManager", url: "https://sportsmanager.app.br/", chave: "projSportsmanagerDesc" },
  { nome: "AI Prompts", url: "https://aiprompts.top", chave: "projAipromptsDesc" },
  { nome: "Sonora IA", url: "https://sonora-ia.com.br", chave: "projSonoraDesc" },
  { nome: "ellymeet", url: "https://ellymeet.com", chave: "projEllymeetDesc" },
  { nome: "CUPIDIN", url: "https://cupidin.com.br", chave: "projCupidinDesc" },
  { nome: "MicroedCode AI", url: "https://microed.com.br/microedcodeai", chave: "projCodesaiDesc" },
  { nome: "AskMyBase", url: "https://microed.com.br/askmybase", chave: "projAskmybaseDesc" },
  { nome: "BaixarPlanos", url: "https://www.microed.com.br/planosdeaulas", chave: "projPlanosDesc" },
];
function registrarDebugAgente(msg: string): void {
  if (!_canalDebugAgente) {
    _canalDebugAgente = vscode.window.createOutputChannel("Microed CodeAI (debug agente)");
  }
  _canalDebugAgente.appendLine(`[${new Date().toISOString()}] ${msg}`);
}

function caminhoArquivoAtivo(): string | undefined {
  return vscode.window.activeTextEditor
    ? vscode.workspace.asRelativePath(vscode.window.activeTextEditor.document.uri, false)
    : undefined;
}

/** Provedor da view de chat exibida no painel lateral do VS Code. */
export class ChatViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = "microedcodeai.chatView";

  private view?: vscode.WebviewView;
  private historico: ChatMessage[] = [];
  private idConversaAtual: string | undefined;
  private controladorAtual?: AbortController;
  private propostas = new Map<string, Acao>();
  private anteriores = new Map<string, string>();
  // Cópia de antes/depois por proposta: o "Ver diff" continua funcionando
  // mesmo depois de a alteração ser aplicada (modo automático) ou rejeitada.
  private diffs = new Map<string, { caminho: string; anterior: string; novo: string }>();
  private contadorProposta = 0;
  // Prévia ao vivo: grava o arquivo durante o streaming e abre a aba do editor.
  private previa?: PreviaAoVivo;
  private originaisAoVivo?: Map<string, string>;
  // Evita disparar uma nova tarefa enquanto a anterior ainda está em execução.
  private tarefaEmAndamento = false;
  // Fila de mensagens enviadas durante uma execução — rodam em sequência.
  private filaMensagens: { id: string; texto: string; avisada: boolean }[] = [];
  private contadorFila = 0;
  private drenandoFila = false;
  // Arquivos alterados na tarefa atual (usado pela pré-visualização).
  private arquivosTarefa = new Set<string>();
  // Conteúdo anterior das alterações da sessão, para permitir reverter.
  private alteracoes = new RegistroAlteracoes();
  // Pedidos de autorização de comando aguardando resposta no próprio chat.
  private execucoesPendentes = new Map<
    string,
    (r: { permitir: boolean; sempre: boolean }) => void
  >();
  private contadorExecucao = 0;
  // Falso quando a última tarefa foi interrompida ou falhou.
  private tarefaConcluidaOk = true;
  // Gravação de voz em andamento para o ditado por IA.
  private gravacao?: Gravacao;
  // Evita iniciar duas capturas enquanto o microfone ainda está abrindo.
  private preparandoDitado = false;

  constructor(
    private readonly contexto: vscode.ExtensionContext,
    private readonly uriExtensao: vscode.Uri
  ) {
    // A URL de pré-visualização é por projeto: ao trocar/adicionar pastas,
    // recarrega a configuração para mostrar o valor do projeto ativo.
    this.contexto.subscriptions.push(
      vscode.workspace.onDidChangeWorkspaceFolders(() => {
        if (this.view) {
          void this.postarConfig();
        }
      })
    );
  }

  public resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;

    webviewView.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.uriExtensao, "media")],
    };

    webviewView.webview.html = this.gerarHtml(webviewView.webview);

    webviewView.webview.onDidReceiveMessage((msg) => this.tratarMensagem(msg));
  }

  public abrirConfiguracoes(): void {
    this.view?.show?.(true);
    this.view?.webview.postMessage({ tipo: "abrirConfiguracoes" });
  }

  public novaConversa(): void {
    this.historico = [];
    this.idConversaAtual = undefined;
    this.propostas.clear();
    this.anteriores.clear();
    this.diffs.clear();
    this.previa = undefined;
    this.originaisAoVivo = undefined;
    this.filaMensagens = [];
    this.arquivosTarefa.clear();
    this.view?.webview.postMessage({ tipo: "limparTela" });
  }

  /** Exibe o painel About com informações da extensão. */
  public mostrarAbout(): void {
    this.view?.show?.(true);
    let versao = "?";
    try {
      // No VSIX instalado: out/chatViewProvider.js → ../package.json
      // No dev (tsc):        out/chatViewProvider.js → ../package.json
      versao = require("../package.json").version || "?";
    } catch { /* ignora */ }
    this.view?.webview.postMessage({
      tipo: "mostrarAbout",
      versao,
    });
  }

  /** Exibe o painel de histórico no chat. */
  public async mostrarHistorico(): Promise<void> {
    this.view?.show?.(true);
    const conversas = await lerHistoricoSalvo();
    const resumo = conversas.map(c => ({
      id: c.id,
      titulo: c.titulo,
      data: c.data,
      resumo: c.mensagens.length > 0 ? c.mensagens[0].conteudo.substring(0, 120) : "",
    }));
    this.view?.webview.postMessage({
      tipo: "historicoCarregado",
      conversas: resumo,
    });
  }

  private async tratarMensagem(msg: any): Promise<void> {
    switch (msg?.tipo) {
      case "webviewPronto":
        await this.enviarConfig();
        break;
      case "salvarConfig":
        await this.salvarConfig(msg.dados);
        break;
      case "aplicarPerfil":
        await this.aplicarPerfil(String(msg.id ?? ""));
        break;
      case "excluirPerfil":
        await this.removerPerfil(String(msg.id ?? ""));
        break;
      case "enviar":
        // Enfileira (ou executa, se estiver livre) a mensagem.
        this.receberMensagem(String(msg.texto ?? ""));
        break;
      case "cancelarNaFila": {
        const id = String(msg.id ?? "");
        const antes = this.filaMensagens.length;
        this.filaMensagens = this.filaMensagens.filter((i) => i.id !== id);
        if (this.filaMensagens.length !== antes) {
          this.view?.webview.postMessage({ tipo: "filaItemCancelado", id });
        }
        break;
      }
      case "parar":
        this.controladorAtual?.abort();
        this.cancelarFila();
        break;
      case "abrirPrevia": {
        const configPrevia = await this.lerConfig();
        // Antes de abrir, tenta detectar o servidor do projeto aberto.
        const detectadaAgora = await this.salvarPreviaDetectada();
        if (detectadaAgora) {
          configPrevia.previaUrl = detectadaAgora;
        }
        await this.abrirPreviaDaTarefa(configPrevia, true);
        break;
      }
      case "listarMicrofones":
        await this.enviarMicrofones();
        break;
      case "iniciarDitado":
        await this.iniciarDitado();
        break;
      case "pararDitado":
        await this.pararDitado();
        break;
      case "abrirPreviaArquivo": {
        const caminho = String(msg.caminho ?? "");
        if (/\.html?$/i.test(caminho)) {
          try {
            await abrirPreviaDeArquivo(caminho);
          } catch (e: any) {
            this.view?.webview.postMessage({
              tipo: "aviso",
              texto: t("previewFailed", e?.message ?? String(e)),
            });
          }
        }
        break;
      }
      case "alternarModoAgente":
        await vscode.workspace
          .getConfiguration("microedcodeai")
          .update("modoAgente", !!msg.valor, vscode.ConfigurationTarget.Global);
        await this.enviarConfig();
        break;
      case "aplicarProposta":
        await this.aplicarProposta(String(msg.id ?? ""));
        break;
      case "rejeitarProposta":
        this.propostas.delete(String(msg.id ?? ""));
        break;
      case "reverterAlteracao":
        await this.reverterAlteracao(String(msg.id ?? ""));
        break;
      case "responderExecucao":
        this.responderExecucao(
          String(msg.id ?? ""),
          msg.permitir === true,
          msg.sempre === true
        );
        break;
      case "reverterTodasAlteracoes":
        await this.reverterTodasAlteracoes();
        break;
      case "verDiff":
        await this.verDiff(String(msg.id ?? ""));
        break;
      case "abrirLink":
        if (typeof msg.url === "string" && /^https?:\/\//.test(msg.url)) {
          vscode.env.openExternal(vscode.Uri.parse(msg.url));
        }
        break;
      case "limpar":
        this.novaConversa();
        break;
      case "alterarIdioma": {
        const novoIdioma = normalizarIdioma(String(msg.idioma ?? ""));
        if (!novoIdioma) {
          break;
        }
        definirIdioma(novoIdioma, this.contexto);
        // Envia o system prompt padrão traduzido diretamente (não via lerConfig)
        const systemPromptPadrao = t("defaultSystemPrompt");
        this.view?.webview.postMessage({
          tipo: "idiomaAlterado",
          idioma: novoIdioma,
          i18n: traducoesWebview(),
          systemPromptPadrao,
          langHtml: codigoLangHtml(novoIdioma),
          rtl: idiomaRtl(novoIdioma),
        });
        break;
      }
      case "atualizarModelos": {
        const cfg = await this.lerConfig();
        const chave = await this.contexto.secrets.get(this.chaveSecreta(cfg.providerType));
        const resultado = await atualizarModelosProvider(
          this.uriExtensao,
          cfg.providerType,
          chave ?? undefined,
          cfg.baseUrl
        );
        this.view?.webview.postMessage({
          tipo: "modelosAtualizados",
          modelos: resultado.modelos,
          status: resultado.status,
        });
        // Feedback visual na barra de status
        const msgStatus = resultado.status === "ok"
          ? t("modelsUpdateOk")
          : t("modelsUpdateFailed");
        this.view?.webview.postMessage({ tipo: "info", texto: msgStatus });
        break;
      }
      case "carregarHistorico": {
        const conversas = await lerHistoricoSalvo();
        // Envia lista de conversas (resumo) para o webview
        const resumo = conversas.map(c => ({
          id: c.id,
          titulo: c.titulo,
          data: c.data,
          resumo: c.mensagens.length > 0 ? c.mensagens[0].conteudo.substring(0, 120) : "",
        }));
        this.view?.webview.postMessage({
          tipo: "historicoCarregado",
          conversas: resumo,
        });
        break;
      }
      case "carregarConversaPorId": {
        const conv = await carregarConversa(String(msg.id ?? ""));
        if (conv) {
          this.idConversaAtual = conv.id;
          this.historico = conv.mensagens.map(m => ({
            role: m.papel === "usuario" ? "user" : "assistant",
            content: m.conteudo,
          }));
          this.view?.webview.postMessage({
            tipo: "carregarConversa",
            mensagens: this.historico.map(m => ({
              role: m.role,
              content: m.content,
              horario: "",
            })),
          });
        }
        break;
      }
      case "apagarHistorico": {
        await apagarHistorico();
        this.historico = [];
        this.idConversaAtual = undefined;
        this.view?.webview.postMessage({ tipo: "historicoCarregado", conversas: [] });
        break;
      }
      case "carregarAbout": {
        this.mostrarAbout();
        break;
      }
    }
  }

  private async aplicarProposta(id: string): Promise<void> {
    const acao = this.propostas.get(id);
    if (!acao || !acao.caminho) {
      return;
    }
    try {
      const anterior =
        this.anteriores.get(id) ?? (await lerConteudoAtual(acao.caminho));
      await aplicarEscrita(acao.caminho, acao.conteudo ?? "");
      const alteracaoId = this.alteracoes.registrar(
        acao.caminho,
        anterior,
        acao.conteudo ?? ""
      );
      this.propostas.delete(id);
      this.anteriores.delete(id);
      this.view?.webview.postMessage({
        tipo: "propostaAplicada",
        id,
        caminho: acao.caminho,
        alteracaoId,
      });
      this.enviarAlteracoes();
      this.historico.push({
        role: "user",
        content: t("historyUserApplied", acao.caminho),
      });
      // Mantém a pré-visualização disponível para o botão/abertura automática.
      this.arquivosTarefa.add(acao.caminho);
      const config = await this.lerConfig();
      if (config.previaAutomatica) {
        void this.abrirPreviaDaTarefa(config);
      }
    } catch (e: any) {
      this.view?.webview.postMessage({
        tipo: "erro",
        texto: t("errorApply", acao.caminho, e?.message ?? String(e)),
      });
    }
  }

  /** Envia ao webview o resumo das alterações da sessão (para o painel). */
  private enviarAlteracoes(): void {
    this.view?.webview.postMessage({
      tipo: "alteracoes",
      itens: this.alteracoes.resumo(),
      pendentes: this.alteracoes.pendentes(),
    });
  }

  /** Reverte uma alteração específica, restaurando o conteúdo anterior. */
  private async reverterAlteracao(id: string): Promise<void> {
    try {
      const resultado = await this.alteracoes.reverter(id);
      if (!resultado) {
        return;
      }
      if (resultado.ids.length > 0) {
        this.view?.webview.postMessage({
          tipo: "alteracoesRevertidas",
          ids: resultado.ids,
          caminhos: [resultado.caminho],
        });
        this.avisar(t("changesRevertDone", resultado.caminho));
      }
      this.enviarAlteracoes();
    } catch (e: any) {
      this.view?.webview.postMessage({
        tipo: "aviso",
        texto: t("changesRevertFailed", e?.message ?? String(e)),
      });
    }
  }

  /** Reverte todas as alterações pendentes da sessão. */
  private async reverterTodasAlteracoes(): Promise<void> {
    try {
      const resultado = await this.alteracoes.reverterTodas();
      if (resultado.ids.length > 0) {
        this.view?.webview.postMessage({
          tipo: "alteracoesRevertidas",
          ids: resultado.ids,
          caminhos: resultado.caminhos,
        });
        this.avisar(t("changesRevertAllDone", String(resultado.caminhos.length)));
      }
      this.enviarAlteracoes();
    } catch (e: any) {
      this.view?.webview.postMessage({
        tipo: "aviso",
        texto: t("changesRevertFailed", e?.message ?? String(e)),
      });
    }
  }

  private async verDiff(id: string): Promise<void> {
    const snapshot = this.diffs.get(id);
    const acao = this.propostas.get(id);
    const caminho = snapshot?.caminho ?? acao?.caminho;
    if (!caminho) {
      return;
    }
    try {
      const anterior = snapshot
        ? snapshot.anterior
        : this.anteriores.get(id) ?? (await lerConteudoAtual(caminho));
      const novo = snapshot ? snapshot.novo : acao?.conteudo ?? "";
      const docAtual = await vscode.workspace.openTextDocument({
        content: anterior,
        language: "plaintext",
      });
      const docNovo = await vscode.workspace.openTextDocument({
        content: novo,
        language: "plaintext",
      });
      await vscode.commands.executeCommand(
        "vscode.diff",
        docAtual.uri,
        docNovo.uri,
        t("wvDiffTitle", caminho)
      );
    } catch (e: any) {
      this.view?.webview.postMessage({
        tipo: "erro",
        texto: t("errorActionFailed", e?.message ?? String(e)),
      });
    }
  }

  private chaveSecreta(tipo: ProviderType): string {
    return `microedcodeai.apiKey.${tipo}`;
  }

  private async lerConfig(): Promise<ConfiguracaoAtual> {
    // Com o escopo do projeto, a URL de pré-visualização vem das configurações
    // da pasta aberta (e não de um valor global da aplicação).
    const pasta = vscode.workspace.workspaceFolders?.[0];
    const cfg = vscode.workspace.getConfiguration("microedcodeai", pasta?.uri);
    const providerType = cfg.get<ProviderType>("providerType", "openai");
    const model = cfg.get<string>("model", "gpt-5.4-mini");
    const baseUrl = cfg.get<string>("baseUrl", "");
    const chave = await this.contexto.secrets.get(this.chaveSecreta(providerType));
    const perfis = lerPerfis(this.contexto);
    const identidadeAtual = identidadePerfil({ providerType, model, baseUrl });
    return {
      providerType,
      model,
      baseUrl,
      temperature: cfg.get<number>("temperature", 0.7),
      systemPrompt: cfg.get<string>("systemPrompt", "") || t("defaultSystemPrompt"),
      regrasGlobais: lerRegrasGlobais(),
      regrasProjeto: await lerRegrasProjeto(),
      modoAgente: cfg.get<boolean>("modoAgente", true),
      aplicarAutomaticamente: cfg.get<boolean>("aplicarAutomaticamente", true),
      previaAutomatica: cfg.get<boolean>("previaAutomatica", true),
      previaUrl: (cfg.get<string>("previaUrl", "") || "").trim(),
      executarComandosAutomaticamente: cfg.get<boolean>(
        "executarComandosAutomaticamente",
        false
      ),
      chaveDefinida: !!chave,
      microfone: cfg.get<string>("microfone", "") || "",
      audioModel: cfg.get<string>("audioModel", "whisper-1") || "whisper-1",
      perfis,
      perfilAtivoId: perfis.find((item) => identidadePerfil(item) === identidadeAtual)?.id ?? "",
    };
  }

  /** Envia apenas a configuração atual ao webview (sem recarregar o chat). */
  private async postarConfig(): Promise<void> {
    const config = await this.lerConfig();
    const modelos = await cacheCompleto(this.uriExtensao);
    this.view?.webview.postMessage({
      tipo: "config",
      dados: {
        ...config,
        baseUrlPadrao: urlBasePadrao(config.providerType),
        modelos,
        i18n: traducoesWebview(),
        idioma: idiomaAtivo(),
        // Nome do projeto aberto: a URL de pré-visualização é salva por projeto.
        projeto: vscode.workspace.workspaceFolders?.[0]?.name ?? "",
      },
    });
  }

  private async enviarConfig(): Promise<void> {
    const config = await this.lerConfig();
    await this.postarConfig();
    // Carrega a última conversa automaticamente (se houver)
    this.carregarUltimaConversa();
    // Alterações da sessão que ainda podem ser revertidas.
    this.enviarAlteracoes();
    // Lista de microfones para a configuração de ditado (em background).
    void this.enviarMicrofones();
    // Em background: tenta buscar do JSON público para atualizar a lista
    this.atualizarModelosEmBackground(config.providerType);
  }

  /** Carrega a última conversa salva e a exibe no chat. */
  private async carregarUltimaConversa(): Promise<void> {
    const ultima = await lerUltimaConversa();
    if (ultima && ultima.mensagens.length > 0) {
      this.idConversaAtual = ultima.id;
      this.historico = ultima.mensagens.map(m => ({
        role: m.papel === "usuario" ? "user" : "assistant",
        content: m.conteudo,
      }));
      // Envia as mensagens para o webview
      this.view?.webview.postMessage({
        tipo: "carregarConversa",
        mensagens: this.historico.map(m => ({
          role: m.role,
          content: m.content,
          horario: "",
        })),
      });
    }
  }

  /** Dispara a atualização de modelos em background (sem bloquear a UI). */
  private async atualizarModelosEmBackground(tipo: ProviderType): Promise<void> {
    try {
      console.log(`[microedcodeai] Iniciando atualização de modelos em background para ${tipo}`);
      const chave = await this.contexto.secrets.get(this.chaveSecreta(tipo));
      const resultado = await atualizarModelosProvider(
        this.uriExtensao,
        tipo,
        chave ?? undefined,
        ""  // usa URL padrão do provedor
      );
      console.log(`[microedcodeai] Resultado da atualização: status=${resultado.status}, provedores=${Object.keys(resultado.modelos).length}`);
      if (resultado.status === "ok") {
        this.view?.webview.postMessage({
          tipo: "modelosAtualizados",
          modelos: resultado.modelos,
        });
      }
    } catch (e: any) {
      console.error(`[microedcodeai] Erro em atualizarModelosEmBackground: ${e?.message || e}`);
    }
  }

  private async salvarConfig(dados: any): Promise<void> {
    const cfg = vscode.workspace.getConfiguration("microedcodeai");
    const tipo = dados.providerType as ProviderType;
    const modelo = String(dados.model ?? "").trim();
    const baseUrlFinal = String(dados.baseUrl ?? "").trim() || urlBasePadrao(tipo);
    let temperaturaAjustada: { para: number } | undefined;
    let temperaturaUsada: number | undefined;

    await cfg.update("providerType", tipo, vscode.ConfigurationTarget.Global);
    await cfg.update("model", modelo, vscode.ConfigurationTarget.Global);
    await cfg.update("baseUrl", String(dados.baseUrl ?? "").trim(), vscode.ConfigurationTarget.Global);
    if (typeof dados.temperature === "number") {
      // Valida a temperatura no momento de salvar: modelos de raciocínio
      // (GPT-5, o1/o3/o4) só aceitam 1 e a Anthropic aceita no máximo 1.
      const efetiva = temperaturaEfetiva(tipo, modelo, dados.temperature);
      await cfg.update("temperature", efetiva, vscode.ConfigurationTarget.Global);
      temperaturaUsada = efetiva;
      if (Math.abs(efetiva - dados.temperature) > 1e-9) {
        temperaturaAjustada = { para: efetiva };
      }
    }
    if (typeof dados.systemPrompt === "string") {
      // Não persiste o system prompt se for igual ao padrão (permite troca de idioma)
      const padraoPt = "Você é um assistente de programação prestativo. Responda sempre em português do Brasil.";
      const padraoEn = "You are a helpful programming assistant. Always respond in English.";
      const enviado = dados.systemPrompt.trim();
      if (enviado === padraoPt || enviado === padraoEn) {
        await cfg.update("systemPrompt", "", vscode.ConfigurationTarget.Global);
      } else {
        await cfg.update("systemPrompt", enviado, vscode.ConfigurationTarget.Global);
      }
    }
    if (typeof dados.regrasGlobais === "string") {
      await salvarRegrasGlobais(dados.regrasGlobais);
    }
    if (typeof dados.regrasProjeto === "string") {
      await salvarRegrasProjeto(dados.regrasProjeto);
    }
    if (typeof dados.aplicarAutomaticamente === "boolean") {
      await cfg.update(
        "aplicarAutomaticamente",
        dados.aplicarAutomaticamente,
        vscode.ConfigurationTarget.Global
      );
    }
    if (typeof dados.previaAutomatica === "boolean") {
      await cfg.update(
        "previaAutomatica",
        dados.previaAutomatica,
        vscode.ConfigurationTarget.Global
      );
    }
    if (typeof dados.previaUrl === "string") {
      await this.salvarPreviaUrlDoProjeto(dados.previaUrl.trim());
    }
    if (typeof dados.executarComandosAutomaticamente === "boolean") {
      await cfg.update(
        "executarComandosAutomaticamente",
        dados.executarComandosAutomaticamente,
        vscode.ConfigurationTarget.Global
      );
    }
    if (typeof dados.microfone === "string") {
      await cfg.update("microfone", dados.microfone.trim(), vscode.ConfigurationTarget.Global);
    }
    if (typeof dados.audioModel === "string" && dados.audioModel.trim()) {
      await cfg.update("audioModel", dados.audioModel.trim(), vscode.ConfigurationTarget.Global);
    }

    const chave = typeof dados.apiKey === "string" ? dados.apiKey.trim() : "";
    if (chave.length > 0) {
      await this.contexto.secrets.store(this.chaveSecreta(tipo), chave);
    }

    // Editando um modelo salvo: remove a versão antiga antes de gravar a nova.
    const perfilAnterior = String(dados?.perfilId ?? "");
    if (perfilAnterior) {
      await excluirPerfil(this.contexto, perfilAnterior);
    }

    // Guarda provedor + modelo + URL para poder reaproveitar depois.
    await registrarPerfil(this.contexto, {
      providerType: tipo,
      model: String(dados.model ?? ""),
      baseUrl: String(dados.baseUrl ?? ""),
    });

    await this.enviarConfig();
    this.view?.webview.postMessage({
      tipo: "info",
      texto: t("configSaved"),
    });
    if (temperaturaAjustada) {
      this.avisar(t("temperatureAdjusted", String(temperaturaAjustada.para), modelo));
    }

    // Testa a configuração imediatamente: erros (chave inválida, modelo
    // inexistente, temperatura não suportada) aparecem no próprio painel,
    // antes de o usuário perder tempo enviando uma mensagem no chat.
    if (!modelo) {
      this.view?.webview.postMessage({ tipo: "configValidada", ok: true });
      return;
    }
    const chaveTeste =
      chave || (await this.contexto.secrets.get(this.chaveSecreta(tipo))) || "";
    const erroValidacao = await this.validarProvedor(
      tipo,
      modelo,
      baseUrlFinal,
      temperaturaUsada,
      chaveTeste
    );
    if (erroValidacao) {
      this.view?.webview.postMessage({
        tipo: "configValidada",
        ok: false,
        texto: erroValidacao,
      });
      void vscode.window.showWarningMessage(t("configValidationFailed", erroValidacao));
    } else {
      this.view?.webview.postMessage({ tipo: "configValidada", ok: true });
    }
  }

  /**
   * Faz uma requisição mínima ao provedor para conferir se as configurações
   * salvas são aceitas. Retorna a mensagem de erro da API ou undefined.
   */
  private async validarProvedor(
    tipo: ProviderType,
    modelo: string,
    baseUrl: string,
    temperatura: number | undefined,
    apiKey: string
  ): Promise<string | undefined> {
    const controlador = new AbortController();
    const limite = setTimeout(() => controlador.abort(), 20000);
    try {
      await streamChat({
        providerType: tipo,
        model: modelo,
        baseUrl,
        apiKey: apiKey || undefined,
        temperature: temperatura,
        messages: [{ role: "user", content: "ping" }],
        signal: controlador.signal,
        onChunk: () => {
          // A resposta não importa: interessa apenas se a API aceita o pedido.
        },
      });
      return undefined;
    } catch (e: any) {
      if (e?.name === "AbortError") {
        return t("configValidationTimeout");
      }
      return e?.message ?? String(e);
    } finally {
      clearTimeout(limite);
    }
  }

  /** Aplica um modelo salvo (provedor, modelo e URL base) e recarrega a tela. */
  private async aplicarPerfil(id: string): Promise<void> {
    const perfil = lerPerfis(this.contexto).find((item) => item.id === id);
    if (!perfil) {
      return;
    }
    const cfg = vscode.workspace.getConfiguration("microedcodeai");
    await cfg.update("providerType", perfil.providerType, vscode.ConfigurationTarget.Global);
    await cfg.update("model", perfil.model, vscode.ConfigurationTarget.Global);
    await cfg.update("baseUrl", perfil.baseUrl, vscode.ConfigurationTarget.Global);
    await registrarPerfil(this.contexto, perfil);
    await this.enviarConfig();
    this.view?.webview.postMessage({
      tipo: "info",
      texto: t("profileApplied", `${this.nomeProvider(perfil.providerType)} · ${perfil.model}`),
    });
  }

  /** Remove um modelo salvo da lista. */
  private async removerPerfil(id: string): Promise<void> {
    if (!id) {
      return;
    }
    await excluirPerfil(this.contexto, id);
    await this.enviarConfig();
  }

  /** Publica no webview a lista de microfones disponíveis e o suporte ao ditado. */
  private async enviarMicrofones(): Promise<void> {
    const config = await this.lerConfig();
    const dispositivos = await listarMicrofones();
    const selecionado = dispositivos.some((item) => String(item.indice) === config.microfone)
      ? config.microfone
      : "";
    this.view?.webview.postMessage({
      tipo: "microfones",
      dispositivos,
      capturaDisponivel: capturaDisponivel(),
      selecionado,
      providerSuporta: providerSuportaTranscricao(config.providerType),
    });
  }

  /** Aviso pontual exibido no chat. */
  private avisar(texto: string): void {
    this.view?.webview.postMessage({ tipo: "aviso", texto });
  }

  /**
   * Aviso do ditado: além da linha no chat, mostra uma notificação nativa do
   * VS Code — o chat pode estar rolado e o usuário não perceberia o motivo de
   * o microfone não gravar.
   */
  private avisarDitado(texto: string, oferecerConfiguracao = false): void {
    this.avisar(texto);
    const botoes = oferecerConfiguracao ? [t("audioOpenSettings")] : [];
    void vscode.window.showWarningMessage(texto, ...botoes).then((escolha) => {
      if (escolha) {
        this.abrirConfiguracoes();
      }
    });
  }

  /** Nome traduzido do provedor (usado nos avisos de ditado). */
  private nomeProvider(tipo: ProviderType): string {
    switch (tipo) {
      case "openai":
        return t("providerOpenai");
      case "anthropic":
        return t("providerAnthropic");
      case "deepseek":
        return t("providerDeepseek");
      case "groq":
        return t("providerGroq");
      case "kimi":
        return t("providerKimi");
      case "xai":
        return t("providerXai");
      case "mistral":
        return t("providerMistral");
      case "gemini":
        return t("providerGemini");
      case "openrouter":
        return t("providerOpenRouter");
      case "ollama":
        return t("providerOllama");
      default:
        return t("providerCompativel");
    }
  }

  /** Inicia a gravação de voz (ou para, se já estiver gravando). */
  private async iniciarDitado(): Promise<void> {
    if (this.gravacao) {
      await this.pararDitado();
      return;
    }
    if (this.preparandoDitado) {
      return;
    }
    const config = await this.lerConfig();
    if (!providerSuportaTranscricao(config.providerType)) {
      this.avisarDitado(
        t("audioProviderUnsupported", this.nomeProvider(config.providerType)),
        true
      );
      return;
    }
    if (config.providerType === "openai-compativel" && !config.baseUrl.trim()) {
      this.avisarDitado(t("audioNeedBaseUrl"), true);
      return;
    }
    const chave = await this.contexto.secrets.get(this.chaveSecreta(config.providerType));
    if (!chave) {
      this.avisarDitado(t("audioNeedKey"), true);
      return;
    }
    if (!capturaDisponivel()) {
      this.avisarDitado(t("audioWindowsOnly"));
      return;
    }

    // Vazio = microfone padrão do sistema (waveIn usa -1 para WAVE_MAPPER).
    const indice = config.microfone.trim() === "" ? -1 : Number.parseInt(config.microfone, 10);
    const arquivo = path.join(os.tmpdir(), `microedcodeai-ditado-${Date.now()}.wav`);

    this.preparandoDitado = true;
    this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "preparando" });
    try {
      const gravacao = await iniciarGravacao(Number.isInteger(indice) ? indice : -1, arquivo);
      this.gravacao = gravacao;
      this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "gravando" });
    } catch (erro: any) {
      this.avisarDitado(t("audioError", erro?.message ?? String(erro)));
      this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "ocioso" });
    } finally {
      this.preparandoDitado = false;
    }
  }

  /** Para a gravação, transcreve o áudio e devolve o texto ao campo do chat. */
  private async pararDitado(): Promise<void> {
    const gravacao = this.gravacao;
    if (!gravacao) {
      this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "ocioso" });
      return;
    }
    this.gravacao = undefined;
    this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "transcrevendo" });

    const config = await this.lerConfig();
    const chave = (await this.contexto.secrets.get(this.chaveSecreta(config.providerType))) ?? "";
    try {
      const arquivo = await finalizarGravacao(gravacao);
      if (!arquivo) {
        this.avisar(t("audioNoAudio"));
        return;
      }
      const texto = await transcreverAudio({
        arquivo,
        apiKey: chave,
        baseUrl: config.baseUrl.trim() || urlBasePadrao(config.providerType),
        model: config.audioModel,
        idioma: codigoTranscricao(idiomaAtivo()),
      });
      if (!texto) {
        this.avisar(t("audioEmptyResult"));
        return;
      }
      this.view?.webview.postMessage({ tipo: "ditadoTexto", texto });
    } catch (erro: any) {
      this.avisar(t("audioError", erro?.message ?? String(erro)));
    } finally {
      try {
        fs.unlinkSync(gravacao.arquivo);
      } catch {
        /* arquivo já removido */
      }
      this.view?.webview.postMessage({ tipo: "ditadoEstado", estado: "ocioso" });
    }
  }

  /** Recebe uma mensagem do chat: executa agora ou coloca na fila. */
  private receberMensagem(texto: string): void {
    const conteudo = texto.trim();
    if (conteudo.length === 0) {
      return;
    }
    const id = `f${++this.contadorFila}`;
    const ocupado = this.tarefaEmAndamento || this.drenandoFila;
    this.filaMensagens.push({ id, texto: conteudo, avisada: ocupado });
    if (ocupado) {
      this.view?.webview.postMessage({
        tipo: "mensagemNaFila",
        id,
        texto: conteudo,
      });
    }
    void this.drenarFila();
  }

  /** Executa as mensagens da fila em sequência (uma após a outra). */
  private async drenarFila(): Promise<void> {
    if (this.drenandoFila) {
      return;
    }
    this.drenandoFila = true;
    try {
      while (!this.tarefaEmAndamento && this.filaMensagens.length > 0) {
        const item = this.filaMensagens.shift()!;
        this.view?.webview.postMessage({ tipo: "filaIniciada", id: item.id });
        // Se a mensagem já foi exibida como "na fila", não duplica a bolha.
        await this.enviarMensagem(item.texto, !item.avisada);
      }
    } finally {
      this.drenandoFila = false;
    }
  }

  /** Cancela todas as mensagens que ainda estão na fila. */
  private cancelarFila(): void {
    if (this.filaMensagens.length === 0) {
      return;
    }
    const ids = this.filaMensagens.map((i) => i.id);
    this.filaMensagens = [];
    for (const id of ids) {
      this.view?.webview.postMessage({ tipo: "filaItemCancelado", id });
    }
  }

  /**
   * Grava a URL de pré-visualização nas configurações do projeto aberto
   * (`.vscode/settings.json`). O valor global antigo é removido para não
   * vazar de um projeto para outro.
   */
  private async salvarPreviaUrlDoProjeto(url: string): Promise<void> {
    const pastas = vscode.workspace.workspaceFolders;
    const pasta = pastas?.[0];
    if (!pasta) {
      await vscode.workspace
        .getConfiguration("microedcodeai")
        .update("previaUrl", url, vscode.ConfigurationTarget.Global);
      return;
    }
    const alvo =
      pastas!.length > 1
        ? vscode.ConfigurationTarget.WorkspaceFolder
        : vscode.ConfigurationTarget.Workspace;
    await vscode.workspace
      .getConfiguration("microedcodeai", pasta.uri)
      .update("previaUrl", url, alvo);
    const global = vscode.workspace.getConfiguration("microedcodeai");
    if (global.inspect<string>("previaUrl")?.globalValue !== undefined) {
      await global.update("previaUrl", undefined, vscode.ConfigurationTarget.Global);
    }
  }

  /**
   * Detecta o servidor de desenvolvimento do projeto (Vite/React, Next,
   * Angular, Vue, Astro...) e salva a URL nas configurações do projeto quando
   * ainda não houver uma definida pelo usuário.
   */
  private async salvarPreviaDetectada(): Promise<string | undefined> {
    const pasta = vscode.workspace.workspaceFolders?.[0];
    if (!pasta) {
      return undefined;
    }
    const cfg = vscode.workspace.getConfiguration("microedcodeai", pasta.uri);
    const info = cfg.inspect<string>("previaUrl");
    const definida = info?.workspaceFolderValue ?? info?.workspaceValue;
    if (typeof definida === "string" && definida.trim()) {
      return definida.trim();
    }
    // Configuração global antiga: migra para este projeto em vez de vazar
    // para todos os outros.
    if (typeof info?.globalValue === "string" && info.globalValue.trim()) {
      const herdada = info.globalValue.trim();
      await this.salvarPreviaUrlDoProjeto(herdada);
      return herdada;
    }
    const detectada = detectarPreviaDoProjeto(this.arquivosTarefa);
    if (!detectada) {
      return undefined;
    }
    await this.salvarPreviaUrlDoProjeto(detectada);
    this.avisar(t("previewUrlDetected", detectada));
    return detectada;
  }

  /**
   * Abre a pré-visualização no navegador embutido: a URL configurada (projetos
   * com servidor próprio) ou o último HTML alterado na tarefa.
   */
  private async abrirPreviaDaTarefa(
    config: ConfiguracaoAtual,
    manual = false
  ): Promise<void> {
    try {
      if (config.previaUrl) {
        await abrirUrlNoNavegador(config.previaUrl);
        return;
      }
      const html = this.arquivoHtmlDaTarefa();
      if (html) {
        await abrirPreviaDeArquivo(html);
        return;
      }
      if (manual) {
        this.view?.webview.postMessage({ tipo: "aviso", texto: t("previewNoTarget") });
      }
    } catch (e: any) {
      this.view?.webview.postMessage({
        tipo: "aviso",
        texto: t("previewFailed", e?.message ?? String(e)),
      });
    }
  }

  private arquivoHtmlDaTarefa(): string | undefined {
    const htmls = [...this.arquivosTarefa].filter((c) => /\.html?$/i.test(c));
    if (htmls.length === 0) {
      return undefined;
    }
    // Prefere index.html; senão, o último HTML alterado.
    return (
      htmls.find((c) => /(^|[\\/])index\.html?$/i.test(c)) ??
      htmls[htmls.length - 1]
    );
  }

  /** Comandos que ficam rodando (dev server, watch) vão para o terminal integrado. */
  private comandoDeLongaDuracao(comando: string): boolean {
    return (
      /\b(npm|yarn|pnpm|bun)\s+(run\s+)?(dev|start|serve|watch|preview)\b/i.test(comando) ||
      /\b(vite|next\s+dev|nuxt\s+dev|ng\s+serve|flask\s+run|uvicorn|dotnet\s+(run|watch)|nodemon)\b/i.test(comando)
    );
  }

  /** Comandos de terminal que gravam/alteram arquivos (devem usar a ação de escrita). */
  private comandoEditaArquivo(comando: string): boolean {
    const c = comando.toLowerCase();
    return /\b(set-content|add-content|clear-content|out-file|tee-object|sed\s+-i|perl\s+-[a-z]*i)\b/.test(c)
      || /\b(writealltext|writealllines|writeallbytes|appendalltext|writefile|writefilesync)\b/.test(c);
  }

  /** Comando que executa um script auxiliar (.ps1/.bat/.cmd). */
  private comandoExecutaScript(comando: string): boolean {
    return /\.(ps1|bat|cmd)\b/i.test(comando);
  }

  /** Scripts auxiliares não podem ser criados pelo agente. */
  private arquivoDeScript(caminho?: string): boolean {
    return !!caminho && /\.(ps1|bat|cmd)$/i.test(caminho.trim());
  }

  /**
   * Converte a ação "editar" (substituir um trecho exato) em "escrever" com o
   * conteúdo final. Evita que o modelo precise reescrever arquivos grandes.
   */
  private async converterEdicao(ed: Acao): Promise<Acao | string> {
    const caminho = ed.caminho ?? "";
    const antigo = ed.antigo ?? "";
    const novo = ed.novo ?? "";
    if (!caminho || !antigo) {
      return 'Ação "editar" inválida: informe "caminho", "antigo" e "novo".';
    }
    const original = await lerConteudoAtual(caminho);
    if (!original) {
      return `Não consegui ler "${caminho}" para editar. Confira o caminho com {"acao":"buscar","consulta":"texto"} ou {"acao":"listar"} e tente novamente.`;
    }
    if (!original.includes(antigo)) {
      return `O texto informado em "antigo" não existe em "${caminho}". Leia o arquivo com {"acao":"ler","caminho":"${caminho}"} e use o trecho EXATO, ou grave o arquivo completo com forge:escrever.`;
    }
    return {
      acao: "escrever",
      caminho,
      conteudo: original.split(antigo).join(novo),
      descricao: ed.descricao || "edição de texto",
    };
  }

  private pastaProjeto(): string | undefined {
    const pasta = vscode.workspace.workspaceFolders?.[0];
    return pasta && pasta.uri.scheme === "file" ? pasta.uri.fsPath : undefined;
  }

  /** Resolve uma autorização de comando respondida no próprio chat. */
  private responderExecucao(id: string, permitir: boolean, sempre: boolean): void {
    const resolver = this.execucoesPendentes.get(id);
    if (!resolver) {
      return;
    }
    this.execucoesPendentes.delete(id);
    resolver({ permitir, sempre });
  }

  /**
   * Pede autorização para executar um comando dentro do chat (com opção de
   * autorizar todos). A tarefa fica aguardando a resposta do usuário.
   */
  private perguntarExecucao(
    comando: string
  ): Promise<{ permitir: boolean; sempre: boolean }> {
    const id = `exec${++this.contadorExecucao}`;
    return new Promise((resolver) => {
      const abortar = (): void => {
        this.execucoesPendentes.delete(id);
        resolver({ permitir: false, sempre: false });
      };
      this.execucoesPendentes.set(id, (r) => {
        this.controladorAtual?.signal?.removeEventListener("abort", abortar);
        resolver(r);
      });
      if (this.controladorAtual?.signal?.aborted) {
        abortar();
        return;
      }
      this.controladorAtual?.signal?.addEventListener("abort", abortar, { once: true });
      this.view?.webview.postMessage({ tipo: "pedidoExecucao", id, comando });
    });
  }

  /** Executa um comando solicitado pelo modelo (com confirmação, por padrão). */
  private async executarComando(
    acao: Acao,
    config: ConfiguracaoAtual
  ): Promise<ResultadoAcao> {
    const comando = (acao.comando ?? "").trim();
    if (comando.length === 0) {
      return { acao: "exec", ok: false, saida: t("execEmpty") };
    }
    const pasta = this.pastaProjeto();
    if (!pasta) {
      return { acao: "exec", ok: false, saida: t("execNoWorkspace") };
    }

    if (this.comandoExecutaScript(comando)) {
      registrarDebugAgente(
        `[AGENTE] comando bloqueado (script auxiliar): ${comando.slice(0, 200)}`
      );
      return {
        acao: "exec",
        ok: false,
        saida:
          'Comando bloqueado: NÃO crie nem execute scripts auxiliares (.ps1/.bat/.cmd). ' +
          'Aplique a alteração diretamente com a ação de escrita (forge:escrever) ou, para mudanças pontuais, {"acao": "editar", "caminho": "...", "antigo": "...", "novo": "..."}.',
      };
    }

    // Alterações de arquivo NÃO podem passar pelo terminal: sem a ação de
    // escrita o arquivo muda no disco, mas nenhuma aba é aberta no editor.
    if (this.comandoEditaArquivo(comando)) {
      registrarDebugAgente(
        `[AGENTE] comando bloqueado (edição de arquivo): ${comando.slice(0, 200)}`
      );
      return {
        acao: "exec",
        ok: false,
        saida:
          'Comando bloqueado: não altere arquivos pelo terminal. Aplique a alteração com a ação de escrita — o sistema grava o arquivo e abre a aba do editor:\n' +
          '```forge:escrever caminho="caminho/Arquivo.ext" descricao="resumo"\n<código completo>\n```',
      };
    }

    if (!config.executarComandosAutomaticamente) {
      const decisao = await this.perguntarExecucao(comando);
      if (decisao.sempre) {
        // "Autorizar todos e não perguntar": persiste a escolha para as
        // próximas execuções (fica salva nas configurações).
        await vscode.workspace
          .getConfiguration("microedcodeai")
          .update("executarComandosAutomaticamente", true, vscode.ConfigurationTarget.Global);
        await this.enviarConfig();
      }
      if (!decisao.permitir) {
        return { acao: "exec", ok: false, saida: t("execCancelledByUser") };
      }
    }

    // Servidores/watch: terminal integrado, visível e controlável pelo usuário.
    if (this.comandoDeLongaDuracao(comando)) {
      const terminal = vscode.window.createTerminal({
        name: "Microed CodeAI",
        cwd: pasta,
      });
      terminal.show(true);
      terminal.sendText(comando, true);
      return { acao: "exec", ok: true, saida: t("execStarted", comando) };
    }

    return new Promise<ResultadoAcao>((resolver) => {
      const sinal = this.controladorAtual?.signal;
      let saida = "";
      let finalizado = false;

      const filho = spawn(comando, {
        cwd: pasta,
        shell: true,
        windowsHide: true,
      });

      const encerrar = (codigo: number | null, extra = ""): void => {
        if (finalizado) {
          return;
        }
        finalizado = true;
        clearTimeout(temporizador);
        sinal?.removeEventListener("abort", abortar);
        const texto = (saida + (extra ? `\n${extra}` : "")).trim();
        resolver({
          acao: "exec",
          ok: codigo === 0,
          saida: texto.length > 0 ? texto : t("wvNoOutput"),
        });
      };

      const abortar = (): void => {
        try {
          filho.kill();
        } catch {
          /* já encerrado */
        }
        encerrar(null, t("execCancelledByUser"));
      };

      const temporizador = setTimeout(() => {
        try {
          filho.kill();
        } catch {
          /* já encerrado */
        }
        encerrar(
          null,
          t("execTimeout", String(TIMEOUT_COMANDO_SEGUNDOS))
        );
      }, TIMEOUT_COMANDO_SEGUNDOS * 1000);

      sinal?.addEventListener("abort", abortar, { once: true });

      const acumular = (pedaco: Buffer): void => {
        if (saida.length > LIMITE_SAIDA_COMANDO) {
          return;
        }
        saida += pedaco.toString("utf8");
      };
      filho.stdout?.on("data", acumular);
      filho.stderr?.on("data", acumular);
      filho.on("error", (e) => encerrar(null, e.message));
      filho.on("close", (codigo) => encerrar(codigo));
    });
  }

  private async enviarMensagem(texto: string, avisar = true): Promise<void> {
    const conteudo = texto.trim();
    if (conteudo.length === 0) {
      return;
    }

    const config = await this.lerConfig();
    const apiKey = await this.validarEObterChave(config);
    if (apiKey === null) {
      return;
    }

    if (avisar) {
      this.view?.webview.postMessage({ tipo: "mensagemUsuario", texto: conteudo });
    }

    this.idConversaAtual = await anexarMensagemHistorico(this.idConversaAtual, "usuario", conteudo);

    let entrada = conteudo;
    if (config.modoAgente) {
      const ctx = contextoEditor();
      if (ctx) {
        entrada = `${conteudo}\n\n${t("backendContextEditor")}\n${ctx}`;
      }
    }

    await this.rodarPipeline(config, apiKey, entrada);
  }

  public async gerarTesteUnitario(): Promise<void> {
    if (this.tarefaEmAndamento) {
      return;
    }
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage(t("unitTestNoFile"));
      return;
    }

    const caminho = vscode.workspace.asRelativePath(editor.document.uri, false);
    const linguagem = editor.document.languageId;
    const selecao = editor.document.getText(editor.selection);
    const temSelecao = selecao.trim().length > 0;
    const alvo = temSelecao
      ? t("unitTestTaskSelected", caminho)
      : t("unitTestTaskFile", caminho);

    await this.garantirView();

    const exibicao = t("unitTestUserMessage", alvo);
    this.view?.webview.postMessage({ tipo: "mensagemUsuario", texto: exibicao });
    this.idConversaAtual = await anexarMensagemHistorico(this.idConversaAtual, "usuario", exibicao);


    const partes: string[] = [
      t("unitTestPromptTask", alvo, linguagem),
      "",
      t("unitTestGuidelines"),
      t("unitTestGuideRead"),
      t("unitTestGuideDetect"),
      t("unitTestGuideUpdate"),
      t("unitTestGuideCoverage"),
      t("unitTestGuideLanguage"),
    ];
    if (temSelecao) {
      partes.push("", t("unitTestSelectedSnippet"), "```", selecao.slice(0, 8000), "```");
    }

    const config = await this.lerConfig();
    const apiKey = await this.validarEObterChave(config);
    if (apiKey === null) {
      return;
    }
    await this.rodarPipeline(config, apiKey, partes.join("\n"));
  }

  private async validarEObterChave(
    config: ConfiguracaoAtual
  ): Promise<string | undefined | null> {
    const apiKey = await this.contexto.secrets.get(
      this.chaveSecreta(config.providerType)
    );
    if (exigeChave(config.providerType) && !apiKey) {
      this.view?.webview.postMessage({
        tipo: "erro",
        texto: t("errorNoApiKey"),
      });
      return null;
    }
    if (!config.model || config.model.trim().length === 0) {
      this.view?.webview.postMessage({
        tipo: "erro",
        texto: t("errorNoModel"),
      });
      return null;
    }
    return apiKey ?? undefined;
  }

  private async rodarPipeline(
    config: ConfiguracaoAtual,
    apiKey: string | undefined,
    entrada: string
  ): Promise<void> {
    this.previa = undefined;
    this.originaisAoVivo = undefined;
    this.arquivosTarefa.clear();
    this.tarefaConcluidaOk = true;
    this.historico.push({ role: "user", content: entrada });
    this.controladorAtual = new AbortController();
    this.tarefaEmAndamento = true;
    // Bloqueia o envio no chat até a operação inteira terminar (todos os rounds).
    this.view?.webview.postMessage({ tipo: "inicioTarefa" });
    try {
      await this.executarConversa(config, apiKey);
    } finally {
      this.controladorAtual = undefined;
      this.previa = undefined;
      this.tarefaEmAndamento = false;
      this.view?.webview.postMessage({ tipo: "fimTarefa" });
      // Pré-visualização automática: HTML alterado ou URL de servidor do projeto.
      if (this.tarefaConcluidaOk) {
        // Projeto com dev server criado/aberto: salva a URL nas configurações
        // do projeto para as próximas tarefas já abrirem a prévia correta.
        const detectada = await this.salvarPreviaDetectada();
        if (detectada) {
          config.previaUrl = detectada;
        }
      }
      if (this.tarefaConcluidaOk && config.previaAutomatica) {
        void this.abrirPreviaDaTarefa(config);
      }
      // Se houver mensagens na fila, inicia a próxima automaticamente.
      void this.drenarFila();
    }
  }

  private async garantirView(): Promise<void> {
    if (!this.view) {
      await vscode.commands.executeCommand("microedcodeai.chatView.focus");
      for (let i = 0; i < 30 && !this.view; i++) {
        await new Promise((r) => setTimeout(r, 100));
      }
    } else {
      this.view.show?.(true);
    }
  }

  /** Executa uma única rodada (stream + salva no histórico). Retorna a resposta ou undefined. */
  private async executarPassoAgente(
    config: ConfiguracaoAtual,
    apiKey: string | undefined
  ): Promise<string | undefined> {
    const mensagens: ChatMessage[] = [];
    const base = config.modoAgente ? promptAgente() : config.systemPrompt;
    const regras = await montarRegrasParaPrompt();
    const sistema = [base, regras]
      .filter((parte) => parte && parte.trim().length > 0)
      .join("\n\n");
    if (sistema.length > 0) {
      mensagens.push({ role: "system", content: sistema });
    }
    mensagens.push(...this.historico);

    const respostaBruta = await this.streamarResposta(config, apiKey, mensagens);
    if (respostaBruta === undefined) {
      return undefined;
    }
    // Alguns modelos emitem as ações como XML/DSML (<invoke name="forge:acao">).
    // Normaliza para os blocos fenced do protocolo antes de exibir e de parsear.
    const resposta = normalizarAcoesXml(respostaBruta);

    const respostaLimpa = removerBlocosAcao(resposta, true);
    this.historico.push({ role: "assistant", content: respostaLimpa });
    await anexarMensagemHistorico(this.idConversaAtual, "assistente", respostaLimpa);
    return resposta; // retorna original para parsing de ações
  }

  private configLoopProvider(tipo: string): { maxRodadas: number; maxCharsLeitura: number } {
    switch (tipo) {
      case "anthropic":
        return { maxRodadas: 6, maxCharsLeitura: 12000 };
      case "ollama":
        return { maxRodadas: 5, maxCharsLeitura: 4000 };
      case "deepseek":
      case "openai":
      case "openai-compativel":
      default:
        return { maxRodadas: 8, maxCharsLeitura: 8000 };
    }
  }

  /** Mensagem enviada ao modelo após gravar arquivos: pede comandos pendentes. */
  private mensagemPosEscrita(caminhos: string[], jaExecutou: boolean): string {
    const lista = caminhos.length > 0 ? caminhos.map(c => `- ${c}`).join("\n") : "- (sem caminho informado)";
    const pendente = jaExecutou
      ? "Os comandos desta resposta já foram executados."
      : "Nenhum comando foi executado nesta resposta.";
    return [
      "Arquivos gravados com sucesso:",
      lista,
      "",
      pendente,
      'Se a tarefa exigir comandos (ex.: instalar dependências, rodar build/testes), solicite agora usando {"acao": "exec", "comando": "..."}.',
      "NÃO execute comandos apenas para conferir ou reler o arquivo que você acabou de gravar — a gravação já foi confirmada e a aba foi aberta.",
      'Se a tarefa estiver concluída, responda apenas: CONCLUÍDO.',
    ].join("\n");
  }

  /** Resumo curto da saída de um comando para exibir no chat (a saída longa
   *  fica no terminal integrado, não no chat). */
  private resumirSaidaComando(saida: string): string {
    const linhas = saida.split(/\r?\n/);
    let visivel = linhas.slice(0, 8).join("\n");
    if (visivel.length > 400) {
      visivel = visivel.slice(0, 400);
    }
    if (linhas.length > 8 || visivel.length < saida.length) {
      visivel += "\n… (saída resumida — veja o terminal do VS Code)";
    }
    return visivel;
  }

  /** Executa comandos do agente em sequência e devolve os resultados formatados. */
  private async executarAcoesComando(
    execs: Acao[],
    config: ConfiguracaoAtual,
    limiteChars: number
  ): Promise<string[]> {
    const partes: string[] = [];
    for (const acao of execs) {
      this.view?.webview.postMessage({ tipo: "acao", texto: this.rotuloAcao(acao) });
      const r = await this.executarComando(acao, config);
      this.view?.webview.postMessage({
        tipo: "comandoResultado",
        comando: acao.comando && acao.comando.length > 200
          ? acao.comando.slice(0, 200) + "…"
          : acao.comando ?? "",
        ok: r.ok,
        saida: this.resumirSaidaComando(r.saida),
      });
      const saida = r.saida.length > limiteChars
        ? r.saida.substring(0, limiteChars) + "\n... (truncado)"
        : r.saida;
      partes.push(`### Resultado de exec (${acao.comando ?? ""})\n${r.ok ? "" : "[ERRO] "}${saida}`);
      registrarDebugAgente(`[AGENTE] comando: ${acao.comando} ok=${r.ok}`);
    }
    return partes;
  }

  private async executarConversa(
    config: ConfiguracaoAtual,
    apiKey: string | undefined
  ): Promise<void> {
    // Modo chat normal (sem agente)
    if (!config.modoAgente) {
      const mensagens: ChatMessage[] = [];
      const regras = await montarRegrasParaPrompt();
      const sistema = [config.systemPrompt, regras]
        .filter((parte) => parte && parte.trim().length > 0)
        .join("\n\n");
      if (sistema.length > 0) {
        mensagens.push({ role: "system", content: sistema });
      }
      mensagens.push(...this.historico);

      const resposta = await this.streamarResposta(config, apiKey, mensagens);
      if (resposta === undefined) {
        return;
      }
      this.historico.push({ role: "assistant", content: resposta });
      await anexarMensagemHistorico(this.idConversaAtual, "assistente", removerBlocosAcao(resposta));
      return;
    }

    // ── Modo agente: loop de ações até implementar (limite por provedor) ──
    const { maxRodadas, maxCharsLeitura: MAX_CHARS_LEITURA } =
      this.configLoopProvider(config.providerType);

    // Prévia ao vivo: no modo automático, o código é gravado no arquivo
    // conforme chega (streaming) e a aba do editor é aberta para acompanhar.
    this.previa = new PreviaAoVivo(config.aplicarAutomaticamente);

    // Se o modelo parar no meio (só descrever o próximo passo), cobramos a
    // continuação até 2 vezes antes de encerrar a tarefa.
    let cobrancas = 0;
    // Indica se a rodada anterior executou leituras/comandos.
    let houveAcao = false;
    // Indica se algum arquivo já foi gravado nesta tarefa.
    let jaEscreveu = false;
    // Arquivos gravados nesta tarefa (para fechar com um resumo).
    const gravados = new Set<string>();
    // Rodadas seguidas sem nova escrita depois de já ter gravado: quando o
    // modelo só fica conferindo, a tarefa é encerrada com um resumo.
    let rodadasVerif = 0;

    for (let rodada = 1; rodada <= maxRodadas; rodada++) {
      if (this.controladorAtual?.signal.aborted) {
        return;
      }
      if (rodada > 1) {
        this.previa?.reiniciar();
      }

      const resposta = await this.executarPassoAgente(config, apiKey);
      await this.previa?.concluir();
      this.originaisAoVivo = this.previa?.originais();
      if (!resposta) {
        return;
      }

      // 1) Blocos markdown com caminho (formato universal de escrita)
      const acoesMd = extrairAcoesMarkdown(resposta).filter(
        a => !this.arquivoDeScript(a.caminho)
      );
      if (acoesMd.length > 0) {
        jaEscreveu = true;
        for (const a of acoesMd) {
          await this.registrarProposta(a, config.aplicarAutomaticamente);
        }
        const execsMd = extrairAcoes(resposta).filter(a => a.acao === "exec");
        if (execsMd.length > 0) {
          await this.executarAcoesComando(execsMd, config, MAX_CHARS_LEITURA);
        }
        registrarDebugAgente(`[AGENTE] r${rodada} md: ${acoesMd.length} bloco(s)`);
        // Devolve ao modelo a lista gravada e pede comandos pendentes ou
        // CONCLUÍDO — assim ele continua a tarefa em vez de parar no meio.
        const caminhosMd = acoesMd.map(a => a.caminho ?? "").filter(Boolean);
        caminhosMd.forEach(c => gravados.add(c));
        rodadasVerif = 0;
        this.historico.push({
          role: "user",
          content: this.mensagemPosEscrita(caminhosMd, execsMd.length > 0),
        });
        continue;
      }

      // 2) Ações forge:acao
      const acoesForge = extrairAcoes(resposta);
      const escritas: Acao[] = [];
      const avisos: string[] = [];
      for (const a of acoesForge.filter(a => a.acao === "escrever")) {
        if (this.arquivoDeScript(a.caminho)) {
          registrarDebugAgente(`[AGENTE] escrita de script bloqueada: ${a.caminho}`);
          avisos.push(
            `Escrita bloqueada em "${a.caminho}": NÃO crie scripts auxiliares (.ps1/.bat/.cmd). Grave o arquivo que deve ser alterado com forge:escrever ou use {"acao":"editar","caminho":"...","antigo":"...","novo":"..."}.`
          );
          continue;
        }
        escritas.push(a);
      }
      for (const ed of acoesForge.filter(a => a.acao === "editar")) {
        if (this.arquivoDeScript(ed.caminho)) {
          avisos.push(`Edição bloqueada em "${ed.caminho}": não crie scripts auxiliares.`);
          continue;
        }
        const convertida = await this.converterEdicao(ed);
        if (typeof convertida === "string") {
          avisos.push(convertida);
        } else {
          escritas.push(convertida);
        }
      }
      const execs = acoesForge.filter(a => a.acao === "exec");
      const leituras = acoesForge.filter(
        a => a.acao !== "escrever" && a.acao !== "exec" && a.acao !== "editar"
      );

      if (escritas.length > 0) {
        jaEscreveu = true;
        for (const a of escritas) {
          await this.registrarProposta(a, config.aplicarAutomaticamente);
        }
        // Comandos pedidos na mesma resposta (ex.: criar arquivos + npm install).
        if (execs.length > 0) {
          await this.executarAcoesComando(execs, config, MAX_CHARS_LEITURA);
        }
        registrarDebugAgente(`[AGENTE] r${rodada} forge: ${escritas.length} escrita(s)`);
        // Continua a tarefa: o modelo recebe a lista gravada e responde com
        // comandos pendentes, novas escritas ou CONCLUÍDO.
        const caminhos = escritas.map(a => a.caminho ?? "").filter(Boolean);
        caminhos.forEach(c => gravados.add(c));
        rodadasVerif = 0;
        this.historico.push({
          role: "user",
          content:
            this.mensagemPosEscrita(caminhos, execs.length > 0) +
            (avisos.length > 0 ? "\n\n" + avisos.join("\n") : ""),
        });
        continue;
      }

      // Nada foi gravado, mas houve tentativa bloqueada/ inválida: devolve o
      // motivo ao modelo para ele refazer com a ação correta.
      if (avisos.length > 0) {
        registrarDebugAgente(`[AGENTE] r${rodada} ${avisos.length} aviso(s) de escrita`);
        this.historico.push({
          role: "user",
          content: `${avisos.join("\n\n")}\n\nAgora aplique a alteração com a ação de escrita. NÃO crie scripts e NÃO use exec para editar.`,
        });
        continue;
      }

      // 3) Executa comandos e leituras e devolve os resultados ao modelo
      if (execs.length > 0 || leituras.length > 0) {
        houveAcao = true;
        // Já gravou e agora só está conferindo: encerra em vez de entrar em
        // loop de verificações (o arquivo já está no disco e na aba).
        if (jaEscreveu) {
          rodadasVerif++;
          if (rodadasVerif >= 2) {
            registrarDebugAgente(
              `[AGENTE] r${rodada} encerrando: verificações sem nova escrita após gravar`
            );
            this.postarConclusao([...gravados]);
            return;
          }
        }
        const partes = await this.executarAcoesComando(
          execs,
          config,
          MAX_CHARS_LEITURA
        );
        for (const acao of leituras) {
          this.view?.webview.postMessage({ tipo: "acao", texto: this.rotuloAcao(acao) });
          const r = await executarAcaoLeitura(acao);
          const cabecalho = r.caminho ? `${r.acao} (${r.caminho})` : r.acao;
          const saida = r.saida.length > MAX_CHARS_LEITURA
            ? r.saida.substring(0, MAX_CHARS_LEITURA) + "\n... (truncado)"
            : r.saida;
          partes.push(`### Resultado de ${cabecalho}\n${r.ok ? "" : "[ERRO] "}${saida}`);
          registrarDebugAgente(`[AGENTE] leitura: ${r.acao} ok=${r.ok}`);
        }
        this.historico.push({
          role: "user",
          content: `${partes.join("\n\n")}\n\nContinue a tarefa. Se precisar, leia mais arquivos ou execute comandos com {"acao": "exec", "comando": "..."}. Quando terminar, grave cada arquivo alterado NESTE formato — o sistema grava no disco e abre a aba do editor:\n\`\`\`forge:escrever caminho="src/Arquivo.ext" descricao="resumo"\n<código completo>\n\`\`\`\nNUNCA exiba o código dos arquivos no chat: use apenas a ação de escrita.`,
        });
        continue;
      }

      // Nenhuma ação nesta resposta: o modelo parou no meio (normalmente só
      // descreveu o próximo passo). Cobramos a continuação antes de encerrar.
      const textoFinal = removerBlocosAcao(resposta);
      const declarouConcluido = /\bconclu[ií]d[oa]\b|\bfinalizad[oa]\b|^\s*done\b/i.test(textoFinal);
      if (!declarouConcluido && cobrancas < 2) {
        cobrancas++;
        let instrucao: string;
        const mostrouCodigoNoChat = /```(?!forge)[\s\S]*?```/.test(resposta);
        if (mostrouCodigoNoChat) {
          instrucao = 'Você exibiu o código no chat em vez de gravar o arquivo. NÃO mostre o código no chat. Reenvie cada arquivo alterado com o conteúdo COMPLETO neste formato:\n\n```forge:escrever caminho="src/Arquivo.ext" descricao="resumo"\n<código completo>\n```\nO sistema grava o arquivo no disco e abre a aba do editor automaticamente.';
        } else if (jaEscreveu) {
          instrucao = 'Se a tarefa NÃO terminou, continue AGORA gravando os arquivos restantes com o conteúdo COMPLETO neste formato:\n\n```forge:escrever caminho="src/Arquivo.ext" descricao="resumo"\n<código completo>\n```\nNUNCA exiba o código no chat. Se terminou, responda apenas: CONCLUÍDO.';
        } else if (houveAcao) {
          instrucao = 'Você ainda NÃO gravou nenhum arquivo. Continue a tarefa agora: leia os arquivos que faltam e grave cada alteração com o conteúdo COMPLETO neste formato:\n\n```forge:escrever caminho="src/Arquivo.ext" descricao="resumo"\n<código completo>\n```\nNão apenas descreva o próximo passo — execute a ação e não exiba o código no chat.';
        } else {
          instrucao = 'AGORA IMPLEMENTE o código. Grave cada arquivo modificado com o conteúdo COMPLETO neste formato:\n\n```forge:escrever caminho="src/Arquivo.ext" descricao="resumo"\n<código completo>\n```\nNUNCA exiba o código no chat: apenas grave o arquivo.';
        }
        registrarDebugAgente(`[AGENTE] r${rodada} sem ação — cobrança ${cobrancas}`);
        this.historico.push({ role: "user", content: instrucao });
        continue;
      }
      // Não declarou conclusão e não há mais o que cobrar: fecha com resumo.
      if (jaEscreveu) {
        this.postarConclusao([...gravados]);
      }
      return;
    }
    registrarDebugAgente(`[AGENTE] limite de ${maxRodadas} rodadas atingido`);
    if (jaEscreveu) {
      this.postarConclusao([...gravados]);
    }
  }

  /** Fecha a tarefa com um resumo curto das abas gravadas. */
  private postarConclusao(caminhos: string[]): void {
    if (caminhos.length === 0) {
      return;
    }
    const lista = caminhos.map((c) => `\`${c}\``).join(", ");
    const texto =
      idiomaAtivo() === "pt"
        ? `${caminhos.length === 1 ? "Arquivo gravado" : "Arquivos gravados"}: ${lista}. ${caminhos.length === 1 ? "A aba" : "As abas"} já ${caminhos.length === 1 ? "está" : "estão"} aberta${caminhos.length === 1 ? "" : "s"} no editor.`
        : `${caminhos.length === 1 ? "File saved" : "Files saved"}: ${lista}. The ${caminhos.length === 1 ? "tab is" : "tabs are"} already open in the editor.`;
    registrarDebugAgente(`[AGENTE] conclusão: ${caminhos.join(", ")}`);
    this.view?.webview.postMessage({ tipo: "inicioResposta" });
    this.view?.webview.postMessage({ tipo: "pedaco", texto });
    this.view?.webview.postMessage({ tipo: "fimResposta" });
  }

  private rotuloAcao(acao: Acao): string {
    switch (acao.acao) {
      case "listar":
        return t("agentListing") + (acao.glob ? " (" + acao.glob + ")" : "") + "\u2026";
      case "ler":
        return t("agentReading", acao.caminho ?? "") + "\u2026";
      case "buscar":
        return t("agentSearching", acao.consulta ?? "") + "\u2026";
      case "diagnosticos":
        return acao.caminho
          ? t("agentDiagnosticsOf", acao.caminho) + "\u2026"
          : t("agentDiagnostics") + "\u2026";
      case "exec":
        return t("agentRunningCommand", acao.comando ?? "") + "\u2026";
      default:
        return t("agentExecuting", acao.acao) + "\u2026";
    }
  }

  private async registrarProposta(
    acao: Acao,
    aplicarAuto: boolean
  ): Promise<void> {
    if (!acao.caminho || typeof acao.conteudo !== "string") {
      return;
    }
    const id = `p${++this.contadorProposta}`;
    this.propostas.set(id, acao);
    // Se a prévia ao vivo já gravou o arquivo, o "antes" é o conteúdo original.
    const originalAoVivo = this.originaisAoVivo?.get(acao.caminho);
    const atual = originalAoVivo ?? (await lerConteudoAtual(acao.caminho));
    this.anteriores.set(id, atual);
    this.diffs.set(id, {
      caminho: acao.caminho as string,
      anterior: atual,
      novo: acao.conteudo as string,
    });
    const novo = atual.length === 0;

    if (aplicarAuto) {
      try {
        await aplicarEscrita(acao.caminho, acao.conteudo, originalAoVivo);
        const alteracaoId = this.alteracoes.registrar(
          acao.caminho,
          atual,
          acao.conteudo
        );
        this.propostas.delete(id);
        this.arquivosTarefa.add(acao.caminho);
        this.view?.webview.postMessage({
          tipo: "proposta",
          id,
          caminho: acao.caminho,
          descricao: acao.descricao ?? "",
          novo,
          aplicada: true,
          alteracaoId,
        });
        this.enviarAlteracoes();
        this.historico.push({
          role: "user",
          content: novo
            ? t("historyFileCreated", acao.caminho)
            : t("historyFileUpdated", acao.caminho),
        });
      } catch (e: any) {
        // Desfaz a gravação ao vivo para não deixar conteúdo inválido no disco.
        this.tarefaConcluidaOk = false;
        if (originalAoVivo !== undefined) {
          await restaurarArquivo(acao.caminho, originalAoVivo);
        }
        this.view?.webview.postMessage({
          tipo: "erro",
          texto: t("errorApply", acao.caminho, e?.message ?? String(e)),
        });
      }
      return;
    }

    this.view?.webview.postMessage({
      tipo: "proposta",
      id,
      caminho: acao.caminho,
      descricao: acao.descricao ?? "",
      novo,
      aplicada: false,
    });
  }

  /** Descarta a prévia ao vivo (aborto/erro): volta os arquivos ao original. */
  private async descartarPrevia(): Promise<void> {
    const previa = this.previa;
    this.previa = undefined;
    this.originaisAoVivo = undefined;
    // Aborto/erro: não abre a pré-visualização ao final.
    this.tarefaConcluidaOk = false;
    if (previa) {
      await previa.restaurar();
    }
  }

  private async streamarResposta(
    config: ConfiguracaoAtual,
    apiKey: string | undefined,
    mensagens: ChatMessage[]
  ): Promise<string | undefined> {
    this.view?.webview.postMessage({ tipo: "inicioResposta" });
    let respostaCompleta = "";
    try {
      await streamChat({
        providerType: config.providerType,
        model: config.model,
        baseUrl: config.baseUrl,
        apiKey,
        temperature: config.temperature,
        messages: mensagens,
        signal: this.controladorAtual?.signal,
        onChunk: (pedaco) => {
          respostaCompleta += pedaco;
          this.previa?.alimentar(pedaco);
          this.view?.webview.postMessage({ tipo: "pedaco", texto: pedaco });
        },
      });
      this.view?.webview.postMessage({ tipo: "fimResposta" });
      return respostaCompleta;
    } catch (erro: any) {
      await this.descartarPrevia();
      if (erro?.name === "AbortError") {
        if (respostaCompleta.length > 0) {
          this.historico.push({ role: "assistant", content: respostaCompleta });
        }
        this.view?.webview.postMessage({ tipo: "fimResposta", interrompido: true });
      } else {
        if (this.historico[this.historico.length - 1]?.role === "user") {
          this.historico.pop();
        }
        this.view?.webview.postMessage({
          tipo: "erro",
          texto: erro?.message ?? t("errorIaUnknown"),
        });
      }
      return undefined;
    }
  }

  /** Cards dos projetos da Microed para a página Sobre. */
  private htmlProjetos(): string {
    return PROJETOS_MARKETING.map(
      (p) => `          <div class="projeto-card">
            <div class="projeto-nome">${p.nome}</div>
            <p class="projeto-desc" data-i18n="${p.chave}">${t(p.chave)}</p>
            <a class="projeto-link" href="#" data-url="${p.url}" data-i18n="aboutProjectsCta">${t("aboutProjectsCta")}</a>
          </div>`
    ).join("\n");
  }

  // ----------------------- HTML -----------------------

  private gerarHtml(webview: vscode.Webview): string {
    const uriScript = webview.asWebviewUri(
      vscode.Uri.joinPath(this.uriExtensao, "media", "main.js")
    );
    const uriEstilo = webview.asWebviewUri(
      vscode.Uri.joinPath(this.uriExtensao, "media", "style.css")
    );
    const uriLogo = webview.asWebviewUri(
      vscode.Uri.joinPath(this.uriExtensao, "media", "logof.png")
    );
    const nonce = gerarNonce();
    const lang = codigoLangHtml();
    const dir = idiomaRtl() ? "rtl" : "ltr";

    return /* html */ `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'; font-src ${webview.cspSource};" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="${uriEstilo}" rel="stylesheet" />
  <title data-i18n="appTitleWebview">${t("appTitleWebview")}</title>
</head>
<body>
  <div id="painel-config" class="painel-config oculto">
    <div class="historico-cabecalho painel-cabecalho">
      <span class="historico-titulo" data-i18n="configTitle">${t("configTitle")}</span>
      <button id="btn-fechar-config" class="btn-fechar-historico" data-i18n="historyBack">${t("historyBack")}</button>
    </div>

    <div class="abas-config" role="tablist">
      <button id="aba-modelo" class="aba-config ativa" role="tab" data-i18n="configTabModel">${t("configTabModel")}</button>
      <button id="aba-geral" class="aba-config" role="tab" data-i18n="configTabGeneral">${t("configTabGeneral")}</button>
      <button id="aba-regras" class="aba-config" role="tab" data-i18n="configTabRules">${t("configTabRules")}</button>
    </div>

    <div id="grupo-config-modelo" class="grupo-config">
    <p id="cfg-editando" class="dica cfg-editando oculto"></p>

    <label for="cfg-perfil" data-i18n="profileSavedLabel">${t("profileSavedLabel")}</label>
    <div class="modelo-linha">
      <select id="cfg-perfil"></select>
      <button id="btn-excluir-perfil" class="btn-atualizar-modelos" title="${t("profileDeleteTooltip")}" data-i18n-title="profileDeleteTooltip" disabled>🗑</button>
    </div>

    <label for="cfg-provider" data-i18n="configProvider">${t("configProvider")}</label>
    <select id="cfg-provider">
      <option value="openai" data-i18n="providerOpenai">${t("providerOpenai")}</option>
      <option value="anthropic" data-i18n="providerAnthropic">${t("providerAnthropic")}</option>
      <option value="deepseek" data-i18n="providerDeepseek">${t("providerDeepseek")}</option>
      <option value="groq" data-i18n="providerGroq">${t("providerGroq")}</option>
      <option value="kimi" data-i18n="providerKimi">${t("providerKimi")}</option>
      <option value="xai" data-i18n="providerXai">${t("providerXai")}</option>
      <option value="mistral" data-i18n="providerMistral">${t("providerMistral")}</option>
      <option value="gemini" data-i18n="providerGemini">${t("providerGemini")}</option>
      <option value="openrouter" data-i18n="providerOpenRouter">${t("providerOpenRouter")}</option>
      <option value="ollama" data-i18n="providerOllama">${t("providerOllama")}</option>
      <option value="openai-compativel" data-i18n="providerCompativel">${t("providerCompativel")}</option>
    </select>

    <label for="cfg-modelo-select" data-i18n="configModel">${t("configModel")}</label>
    <div class="modelo-linha">
      <select id="cfg-modelo-select"></select>
      <button id="btn-atualizar-modelos" class="btn-atualizar-modelos" title="${t("refreshModelsTooltip")}" data-i18n-title="refreshModelsTooltip" data-i18n="refreshModels">${t("refreshModels")}</button>
    </div>

    <label for="cfg-baseurl"><span data-i18n="configBaseUrl">${t("configBaseUrl")}</span> <span class="dica" data-i18n="configBaseUrlOptional">${t("configBaseUrlOptional")}</span></label>
    <input id="cfg-baseurl" placeholder="${t("configBaseUrlPlaceholder")}" data-i18n-placeholder="configBaseUrlPlaceholder" />

    <label for="cfg-apikey" data-i18n="configApiKey">${t("configApiKey")}</label>
    <input id="cfg-apikey" type="password" placeholder="${t("configApiKeyPlaceholder")}" data-i18n-placeholder="configApiKeyPlaceholder" />
    <span id="cfg-status-chave" class="dica"></span>
    <a id="cfg-link-chave" class="link-chave oculto" href="#" data-i18n="configGetApiKey">${t("configGetApiKey")}</a>

    <label for="cfg-temp"><span data-i18n="configTemperature">${t("configTemperature")}</span>: <span id="cfg-temp-valor">0.7</span></label>
    <input id="cfg-temp" type="range" min="0" max="2" step="0.1" value="0.7" />
    <p id="cfg-temp-aviso" class="dica cfg-temp-aviso oculto"></p>

    <label for="cfg-system" data-i18n="configSystemPrompt">${t("configSystemPrompt")}</label>
    <textarea id="cfg-system" rows="10"></textarea>
    </div>

    <div id="grupo-config-geral" class="grupo-config oculto">
    <label for="sel-idioma" data-i18n="configLanguage">${t("configLanguage")}</label>
    <select id="sel-idioma" class="sel-idioma-config">
${IDIOMAS.map((i) => `      <option value="${i.code}">${i.flag} ${i.label}</option>`).join("\n")}
    </select>

    <label class="check-config" title="${t("configApplyAutoTooltip")}" data-i18n-title="configApplyAutoTooltip">
      <input id="cfg-aplicar-auto" type="checkbox" />
      <span data-i18n="configApplyAuto">${t("configApplyAuto")}</span>
    </label>

    <label class="check-config" title="${t("configPreviewAutoTooltip")}" data-i18n-title="configPreviewAutoTooltip">
      <input id="cfg-previa-auto" type="checkbox" />
      <span data-i18n="configPreviewAuto">${t("configPreviewAuto")}</span>
    </label>

    <label for="cfg-previa-url" data-i18n="configPreviewUrl">${t("configPreviewUrl")}</label>
    <input id="cfg-previa-url" placeholder="${t("configPreviewUrlPlaceholder")}" data-i18n-placeholder="configPreviewUrlPlaceholder" />
    <p class="dica" id="previa-url-hint">
      <span data-i18n="configPreviewUrlHint">${t("configPreviewUrlHint")}</span>
      <span id="previa-url-projeto" class="previa-url-projeto"></span>
    </p>

    <label class="check-config" title="${t("configExecAutoTooltip")}" data-i18n-title="configExecAutoTooltip">
      <input id="cfg-exec-auto" type="checkbox" />
      <span data-i18n="configExecAuto">${t("configExecAuto")}</span>
    </label>

    <div class="secao-audio">
      <label class="secao-audio-titulo" data-i18n="audioConfigTitle">${t("audioConfigTitle")}</label>
      <p class="dica" data-i18n="audioProviderNotice">${t("audioProviderNotice")}</p>
      <p id="audio-aviso" class="dica audio-aviso oculto"></p>

      <label for="cfg-microfone" data-i18n="audioMicLabel">${t("audioMicLabel")}</label>
      <div class="modelo-linha">
        <select id="cfg-microfone"></select>
        <button id="btn-atualizar-microfones" class="btn-atualizar-modelos" title="${t("audioRefreshMics")}" data-i18n-title="audioRefreshMics">🔄</button>
      </div>

      <label for="cfg-audio-modelo" data-i18n="audioModelLabel">${t("audioModelLabel")}</label>
      <input id="cfg-audio-modelo" placeholder="whisper-1" />
      <span class="dica" data-i18n="audioModelHint">${t("audioModelHint")}</span>
    </div>
    </div>

    <div id="grupo-config-regras" class="grupo-config oculto">
    <p class="dica" data-i18n="configRulesIntro">${t("configRulesIntro")}</p>

    <label for="cfg-regras-globais" data-i18n="configRulesGlobalLabel">${t("configRulesGlobalLabel")}</label>
    <textarea id="cfg-regras-globais" rows="8" placeholder="${t("configRulesPlaceholder")}" data-i18n-placeholder="configRulesPlaceholder"></textarea>
    <p class="dica" data-i18n="configRulesGlobalHint">${t("configRulesGlobalHint")}</p>

    <label for="cfg-regras-projeto" data-i18n="configRulesProjectLabel">${t("configRulesProjectLabel")}</label>
    <textarea id="cfg-regras-projeto" rows="8" placeholder="${t("configRulesPlaceholder")}" data-i18n-placeholder="configRulesPlaceholder"></textarea>
    <p class="dica">
      <span data-i18n="configRulesProjectHint">${t("configRulesProjectHint")}</span>
      <span id="regras-projeto-nome" class="previa-url-projeto"></span>
    </p>
    </div>

    <p id="cfg-validacao" class="dica cfg-validacao oculto"></p>

    <div class="acoes-config">
      <button id="btn-salvar" class="primario" data-i18n="configSave">${t("configSave")}</button>
      <button id="btn-cancelar" class="secundario" data-i18n="configCancel">${t("configCancel")}</button>
    </div>

    <div class="sobre">
      <span data-i18n="aboutText">${t("aboutText")}</span>
      <a id="cfg-link-sobre" class="link-chave" href="#" data-url="https://microed.com.br/microedcodeai">https://microed.com.br/microedcodeai</a>
    </div>
  </div>

  <div id="painel-chat" class="painel-chat">
    <a id="propaganda" class="propaganda" href="#" data-url="https://microed.com.br/microedcodeai" title="${t("promoTitle")}" data-i18n-title="promoTitle">
      <img class="propaganda-logo" src="${uriLogo}" alt="Microed CodeAI" />
      <span class="propaganda-texto" data-i18n="promoText">${t("promoText")}</span>
      <span class="propaganda-cta" data-i18n="promoCta">${t("promoCta")}</span>
    </a>

    <!-- Painel de histórico -->
    <div id="painel-historico" class="painel-historico oculto">
      <div class="historico-cabecalho">
        <span class="historico-titulo" data-i18n="historyTitle">${t("historyTitle")}</span>
        <button id="btn-fechar-historico" class="btn-fechar-historico" data-i18n="historyBack">${t("historyBack")}</button>
      </div>
      <div id="lista-historico" class="lista-historico"></div>
      <div class="historico-rodape">
        <button id="btn-apagar-historico" class="btn-apagar-historico" data-i18n="historyDelete">${t("historyDelete")}</button>
      </div>
    </div>

    <!-- Painel About -->
    <div id="painel-about" class="painel-about oculto">
      <div class="historico-cabecalho">
        <span class="historico-titulo" data-i18n="aboutTitle">${t("aboutTitle")}</span>
        <button id="btn-fechar-about" class="btn-fechar-historico" data-i18n="historyBack">${t("historyBack")}</button>
      </div>
      <div class="about-conteudo">
        <div class="about-logo"><img src="${uriLogo}" alt="Microed CodeAI" width="64" height="64" /></div>
        <p class="about-desc" data-i18n="aboutDescription">${t("aboutDescription")}</p>
        <div class="about-info">
          <span class="about-label" data-i18n="aboutVersion">${t("aboutVersion")}</span>: <strong id="about-versao">—</strong>
        </div>
        <div class="about-info">
          <span class="about-label" data-i18n="aboutPublisher">${t("aboutPublisher")}</span>: <strong>Microed Sistemas</strong>
        </div>
        <div class="about-links">
          <span class="about-label" data-i18n="aboutLinks">${t("aboutLinks")}</span>:
          <a href="#" data-url="https://microed.com.br/microedcodeai">microed.com.br/microedcodeai</a>
          <a href="#" data-url="https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai">VS Code Marketplace</a>
        </div>
        <div class="about-projetos">
          <h3 class="about-projetos-titulo" data-i18n="aboutProjectsTitle">${t("aboutProjectsTitle")}</h3>
          <p class="about-projetos-intro" data-i18n="aboutProjectsIntro">${t("aboutProjectsIntro")}</p>
          ${this.htmlProjetos()}
        </div>
      </div>
    </div>

    <!-- Painel de alterações da sessão (reverter) -->
    <div id="painel-alteracoes" class="painel-historico oculto">
      <div class="historico-cabecalho">
        <span class="historico-titulo" data-i18n="changesTitle">${t("changesTitle")}</span>
        <button id="btn-fechar-alteracoes" class="btn-fechar-historico" data-i18n="historyBack">${t("historyBack")}</button>
      </div>
      <div id="lista-alteracoes" class="lista-historico"></div>
      <div class="historico-rodape">
        <button id="btn-reverter-tudo" class="btn-apagar-historico" data-i18n="changesRevertAll">${t("changesRevertAll")}</button>
      </div>
    </div>

    <div id="mensagens" class="mensagens">
      <div class="boas-vindas">
        <h3 data-i18n="chatWelcomeTitle">${t("chatWelcomeTitle")}</h3>
        <p data-i18n="chatWelcomeText1">${t("chatWelcomeText1")}</p>
        <p data-i18n="chatWelcomeText2">${t("chatWelcomeText2")}</p>
      </div>
    </div>

    <div class="barra-perfis">
      <select id="chat-perfil" title="${t("profileSavedLabel")}" data-i18n-title="profileSavedLabel"></select>
      <button id="btn-editar-perfil-chat" class="btn-status" title="${t("profileEditTooltip")}" data-i18n-title="profileEditTooltip" disabled>✏</button>
      <button id="btn-excluir-perfil-chat" class="btn-status" title="${t("profileDeleteTooltip")}" data-i18n-title="profileDeleteTooltip" disabled>🗑</button>
    </div>

    <div class="barra-status">
      <span id="status-modelo" class="status-modelo"></span>
      <div class="barra-status-direita">
        <button id="btn-previa" class="btn-status btn-previa" title="${t("previewTooltip")}" data-i18n-title="previewTooltip">🌐 <span data-i18n="previewButton">${t("previewButton")}</span></button>
        <button id="btn-alteracoes" class="btn-status oculto" title="${t("changesTooltip")}" data-i18n-title="changesTooltip">↩<span id="alteracoes-contador"></span></button>
        <button id="btn-historico" class="btn-status" title="${t("historyToggleTooltip")}" data-i18n-title="historyToggleTooltip">📋</button>
        <button id="btn-about" class="btn-status" title="Sobre / About">ℹ</button>
        <label class="toggle-agente" title="${t("chatAgentTooltip")}" data-i18n-title="chatAgentTooltip">
          <input id="chk-agente" type="checkbox" />
          <span data-i18n="chatAgentToggle">${t("chatAgentToggle")}</span>
        </label>
      </div>
    </div>

    <div class="area-entrada">
      <textarea id="entrada" rows="1" placeholder="${t("chatPlaceholder")}" data-i18n-placeholder="chatPlaceholder"></textarea>
      <button id="btn-audio" class="btn-audio" title="${t("audioButton")}" data-i18n-title="audioButton">🎤</button>
      <button id="btn-enviar" class="primario" title="${t("chatSend")}" data-i18n-title="chatSend" data-i18n="chatSend">${t("chatSend")}</button>
      <button id="btn-parar" class="secundario oculto" title="${t("chatStop")}" data-i18n-title="chatStop" data-i18n="chatStop">${t("chatStop")}</button>
    </div>
  </div>

  <script nonce="${nonce}" src="${uriScript}"></script>
</body>
</html>`;
  }
}

function gerarNonce(): string {
  let texto = "";
  const possiveis =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  for (let i = 0; i < 32; i++) {
    texto += possiveis.charAt(Math.floor(Math.random() * possiveis.length));
  }
  return texto;
}
