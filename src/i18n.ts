/**
 * Sistema de internacionalização (i18n) da extensão Microed CodeAI.
 *
 * Idiomas suportados (os mesmos do projeto ellymeet):
 * pt, en, es, fr, de, it, ja, ko, zh-CN, ru, ar e hi.
 *
 * O idioma padrão acompanha o idioma da interface do VS Code. O usuário pode
 * sobrescrever via configuração `microedcodeai.idioma` ou pelo seletor do chat.
 */
import * as vscode from "vscode";
import { es } from "./idiomas/es";
import { fr } from "./idiomas/fr";
import { de } from "./idiomas/de";
import { it } from "./idiomas/it";
import { ja } from "./idiomas/ja";
import { ko } from "./idiomas/ko";
import { zhCN } from "./idiomas/zh";
import { ru } from "./idiomas/ru";
import { ar } from "./idiomas/ar";
import { hi } from "./idiomas/hi";

export type Idioma =
  | "pt"
  | "en"
  | "es"
  | "fr"
  | "de"
  | "it"
  | "ja"
  | "ko"
  | "zh-CN"
  | "ru"
  | "ar"
  | "hi";

export interface IdiomaInfo {
  code: Idioma;
  /** Nome nativo do idioma, usado no seletor. */
  label: string;
  englishLabel: string;
  flag: string;
  /** Escrita da direita para a esquerda. */
  rtl?: boolean;
}

/** Lista canônica de idiomas — espelha `src/config/languages.ts` do ellymeet. */
export const IDIOMAS: readonly IdiomaInfo[] = [
  { code: "pt", label: "Português (Brasil)", englishLabel: "Portuguese (Brazil)", flag: "🇧🇷" },
  { code: "en", label: "English (US)", englishLabel: "English (US)", flag: "🇺🇸" },
  { code: "es", label: "Español", englishLabel: "Spanish", flag: "🇪🇸" },
  { code: "fr", label: "Français", englishLabel: "French", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", englishLabel: "German", flag: "🇩🇪" },
  { code: "it", label: "Italiano", englishLabel: "Italian", flag: "🇮🇹" },
  { code: "ja", label: "日本語", englishLabel: "Japanese", flag: "🇯🇵" },
  { code: "ko", label: "한국어", englishLabel: "Korean", flag: "🇰🇷" },
  { code: "zh-CN", label: "中文 (简体)", englishLabel: "Chinese (Simplified)", flag: "🇨🇳" },
  { code: "ru", label: "Русский", englishLabel: "Russian", flag: "🇷🇺" },
  { code: "ar", label: "العربية", englishLabel: "Arabic", flag: "🇸🇦", rtl: true },
  { code: "hi", label: "हिन्दी", englishLabel: "Hindi", flag: "🇮🇳" },
];

/** Mensagens traduzidas. Use `t()` para acessar. */
export const MENSAGENS = {
  // ── Títulos e marca ──
  appName: { pt: "Microed CodeAI", en: "Microed CodeAI" },
  appTitleWebview: { pt: "Microed CodeAI", en: "Microed CodeAI" },

  // ── Barra lateral e comandos ──
  sidebarTitle: { pt: "Microed CodeAI", en: "Microed CodeAI" },
  cmdNewChat: { pt: "Microed CodeAI: Nova conversa", en: "Microed CodeAI: New chat" },
  cmdOpenSettings: { pt: "Microed CodeAI: Configurar provedor de IA", en: "Microed CodeAI: Configure AI provider" },
  cmdClearKeys: { pt: "Microed CodeAI: Limpar chaves de API salvas", en: "Microed CodeAI: Clear saved API keys" },
  cmdAbout: { pt: "Microed CodeAI: Sobre", en: "Microed CodeAI: About" },
  cmdUnitTest: { pt: "Criar ou atualizar teste unitário", en: "Create or update unit test" },
  cmdHistory: { pt: "Microed CodeAI: Histórico de conversas", en: "Microed CodeAI: Chat history" },


  

  // ── Mensagens do sistema (notificações) ──
  keysCleared: { pt: "microedcode.ai: chaves de API salvas foram removidas.", en: "microedcode.ai: saved API keys have been removed." },
  aboutMessage: { pt: "microedcode.ai — extensão criada por Microed Sistemas.", en: "microedcode.ai — extension created by Microed Sistemas." },
  aboutVisitSite: { pt: "Visitar site (microed.com.br/microedcodeai)", en: "Visit website (microed.com.br/microedcodeai)" },
  historyNoWorkspace: { pt: "microedcode.ai: abra uma pasta de projeto para ver o histórico.", en: "microedcode.ai: open a project folder to view history." },
  historyEmpty: { pt: "microedcode.ai: ainda não há histórico salvo neste projeto.", en: "microedcode.ai: no history saved in this project yet." },
  unitTestNoFile: { pt: "microedcode.ai: abra um arquivo de código para gerar testes unitários.", en: "microedcode.ai: open a source code file to generate unit tests." },

  // ── Configuração do provedor (painel) ──
  configTitle: { pt: "Configuração do provedor", en: "Provider configuration" },
  configTabModel: { pt: "Modelo e provedor", en: "Model and provider" },
  configTabGeneral: { pt: "Outras configurações", en: "Other settings" },
  configTabRules: { pt: "Regras", en: "Rules" },
  configLanguage: { pt: "Idioma", en: "Language" },
  configProvider: { pt: "Provedor de IA", en: "AI Provider" },
  configModel: { pt: "Modelo", en: "Model" },
  defaultSystemPrompt: { pt: "Você é um assistente de programação prestativo. Responda sempre em português do Brasil.", en: "You are a helpful programming assistant. Always respond in English." },
  configModelPlaceholder: { pt: "digite o nome do modelo", en: "type the model name" },
  configBaseUrl: { pt: "URL base", en: "Base URL" },
  configBaseUrlOptional: { pt: "(opcional)", en: "(optional)" },
  configBaseUrlPlaceholder: { pt: "usar padrão do provedor", en: "use provider default" },
  configApiKey: { pt: "Chave de API", en: "API Key" },
  configApiKeyPlaceholder: { pt: "cole sua chave aqui", en: "paste your key here" },
  configApiKeyStatusSaved: { pt: "✔ Chave salva no SecretStorage", en: "✔ Key saved in SecretStorage" },
  configGetApiKey: { pt: "Obter chave de API", en: "Get API key" },
  configTemperature: { pt: "Temperatura", en: "Temperature" },
  temperatureFixed: { pt: "Este modelo só aceita temperatura 1 (padrão).", en: "This model only accepts temperature 1 (default)." },
  temperatureAdjusted: { pt: "Temperatura ajustada para %s: o modelo %s só aceita esse valor.", en: "Temperature adjusted to %s: model %s only accepts this value." },
  configValidating: { pt: "Validando provedor…", en: "Validating provider…" },
  configValidationFailed: { pt: "Não foi possível validar o provedor: %s", en: "Could not validate the provider: %s" },
  configValidationTimeout: { pt: "Tempo esgotado ao contatar o provedor. Verifique a URL base e a conexão.", en: "Timed out contacting the provider. Check the base URL and your connection." },
  configSystemPrompt: { pt: "Instrução de sistema", en: "System prompt" },
  configRulesIntro: {
    pt: "Regras permanentes aplicadas ao agente. Elas são somadas à instrução de sistema e valem em todas as mensagens.",
    en: "Permanent rules applied to the agent. They are added to the system prompt and apply to every message.",
  },
  configRulesGlobalLabel: { pt: "Regras do sistema (globais)", en: "System rules (global)" },
  configRulesGlobalHint: { pt: "Valem para todos os projetos desta máquina.", en: "Apply to every project on this machine." },
  configRulesProjectLabel: { pt: "Regras deste projeto", en: "Rules for this project" },
  configRulesProjectHint: { pt: "Salvas em .microedcodeai/regras.md dentro do projeto.", en: "Saved in .microedcodeai/regras.md inside the project." },
  configRulesNoProject: { pt: "Abra uma pasta de projeto para definir regras específicas.", en: "Open a project folder to define project-specific rules." },
  configRulesPlaceholder: { pt: "Ex.: nomes de variáveis em inglês e comentários em português.", en: "E.g. English variable names and comments in Portuguese." },
  configApplyAuto: { pt: "Aplicar alterações automaticamente nos arquivos", en: "Apply changes to files automatically" },
  configApplyAutoTooltip: { pt: "Quando ativado, a IA altera os arquivos imediatamente. Desative para revisar e aprovar cada mudança antes de aplicar.", en: "When enabled, AI changes files immediately. Disable to review and approve each change before applying." },
  configPreviewAuto: { pt: "Abrir pré-visualização ao concluir", en: "Open preview when finished" },
  configPreviewAutoTooltip: { pt: "Quando houver um arquivo HTML alterado (ou uma URL de pré-visualização configurada), abre a página no navegador embutido ao final da tarefa.", en: "When an HTML file is changed (or a preview URL is set), opens the page in the embedded browser when the task finishes." },
  configPreviewUrl: { pt: "URL de pré-visualização (deste projeto)", en: "Preview URL (this project)" },
  configPreviewUrlPlaceholder: { pt: "http://localhost:3000 (opcional)", en: "http://localhost:3000 (optional)" },
  configPreviewUrlHint: { pt: "Salva nas configurações deste projeto (.vscode/settings.json), não nas da aplicação.", en: "Saved in this project's settings (.vscode/settings.json), not in the application's." },
  configPreviewUrlNoProject: { pt: "Abra uma pasta de projeto para definir a URL de pré-visualização.", en: "Open a project folder to set the preview URL." },
  previewTooltip: { pt: "Abrir pré-visualização no navegador embutido", en: "Open preview in the embedded browser" },
  previewButton: { pt: "Visualizar", en: "Preview" },
  proposalPreview: { pt: "Visualizar página", en: "Preview page" },
  previewNoTarget: { pt: "Nenhum HTML alterado nesta tarefa e nenhuma URL de pré-visualização configurada.", en: "No HTML changed in this task and no preview URL configured." },
  previewFailed: { pt: "Falha ao abrir a pré-visualização: %s", en: "Failed to open preview: %s" },
  previewUrlDetected: {
    pt: "URL de pré-visualização detectada para este projeto: %s",
    en: "Preview URL detected for this project: %s",
  },
  configExecAuto: { pt: "Executar comandos automaticamente", en: "Run commands automatically" },
  configExecAutoTooltip: { pt: "Quando ativado, o agente executa comandos no terminal (npm install, npm run dev, testes) sem pedir confirmação. Use com cuidado.", en: "When enabled, the agent runs terminal commands (npm install, npm run dev, tests) without asking for confirmation. Use with care." },
  execConfirm: { pt: "Executar este comando no terminal?\n\n%s", en: "Run this command in the terminal?\n\n%s" },
  execRun: { pt: "Executar", en: "Run" },
  execCancel: { pt: "Cancelar", en: "Cancel" },
  execAskTitle: { pt: "O agente quer executar um comando no terminal:", en: "The agent wants to run a terminal command:" },
  execAlwaysAllow: { pt: "Autorizar todos os comandos e não perguntar mais", en: "Allow all commands and stop asking" },
  execApproved: { pt: "Autorizado. Executando…", en: "Approved. Running…" },
  execDenied: { pt: "Não autorizado.", en: "Not authorized." },
  execEmpty: { pt: "Nenhum comando informado.", en: "No command provided." },
  execCancelledByUser: { pt: "Execução cancelada pelo usuário.", en: "Execution cancelled by the user." },
  execNoWorkspace: { pt: "Nenhuma pasta de projeto aberta para executar o comando.", en: "No project folder open to run the command." },
  execStarted: { pt: "Comando iniciado no terminal integrado: %s", en: "Command started in the integrated terminal: %s" },
  execTimeout: { pt: "Comando interrompido após %s segundos sem terminar.", en: "Command stopped after %s seconds without finishing." },
  wvTerminal: { pt: "Terminal", en: "Terminal" },
  wvNoOutput: { pt: "(sem saída)", en: "(no output)" },
  configSave: { pt: "Salvar", en: "Save" },
  configCancel: { pt: "Cancelar", en: "Cancel" },
  configSaved: { pt: "Configuração salva com sucesso.", en: "Configuration saved successfully." },

  // ── Modelo "Outro" ──
  modelOther: { pt: "Outro (digitar manualmente)", en: "Other (type manually)" },
  modelBaseUrlPlaceholder: { pt: "padrão: ", en: "default: " },
  modelBaseUrlPlaceholderRequired: { pt: "informe a URL base (obrigatório)", en: "enter the base URL (required)" },

  // ── Chat ──
  chatWelcomeTitle: { pt: "Bem-vindo ao Microed CodeAI", en: "Welcome to Microed CodeAI" },
  chatWelcomeText1: { pt: 'Converse com a IA diretamente no VS Code. Com o <strong>Modo Agente</strong> ativado, a IA pode analisar a lógica do projeto, ler arquivos, propor a criação/atualização de código e ajudar a corrigir bugs.', en: 'Chat with AI directly in VS Code. With <strong>Agent Mode</strong> enabled, the AI can analyze project logic, read files, propose code creation/updates and help fix bugs.' },
  chatWelcomeText2: { pt: "Clique na engrenagem para escolher o provedor, o modelo e informar sua chave de API.", en: "Click the gear icon to choose the provider, model and enter your API key." },
  chatAgentToggle: { pt: "Modo Agente", en: "Agent Mode" },
  chatAgentTooltip: { pt: "No modo agente, a IA lê arquivos e propõe alterações no código", en: "In agent mode, AI reads files and proposes code changes" },
  chatPlaceholder: { pt: "Pergunte algo... (Enter para enviar, Shift+Enter para nova linha)", en: "Ask something... (Enter to send, Shift+Enter for new line)" },
  chatSend: { pt: "Enviar", en: "Send" },
  chatStop: { pt: "Parar", en: "Stop" },

  // ── Propaganda ──
  promoTitle: { pt: "Conheça o Microed CodeAI", en: "Discover Microed CodeAI" },
  promoText: { pt: "<strong>Microed CodeAI</strong> · soluções em IA por Microed Sistemas", en: "<strong>Microed CodeAI</strong> · AI solutions by Microed Sistemas" },
  promoCta: { pt: "Saiba mais →", en: "Learn more →" },

  // ── Sobre ──
  aboutText: { pt: "Sobre: extensão criada por <strong>Microed Sistemas</strong>", en: "About: extension created by <strong>Microed Sistemas</strong>" },

  // ── Propostas ──
  proposalApply: { pt: "Aplicar", en: "Apply" },
  proposalDiff: { pt: "Ver diff", en: "View diff" },
  proposalReject: { pt: "Rejeitar", en: "Reject" },
  proposalCreateFile: { pt: "Criar arquivo: ", en: "Create file: " },
  proposalUpdateFile: { pt: "Atualizar arquivo: ", en: "Update file: " },
  proposalFileCreated: { pt: "Arquivo criado: ", en: "File created: " },
  proposalFileUpdated: { pt: "Arquivo atualizado: ", en: "File updated: " },
  proposalApplied: { pt: "Alteração aplicada.", en: "Change applied." },
  proposalError: { pt: "Falha ao aplicar a alteração em ", en: "Failed to apply change to " },

  // ── Alterações da sessão (reverter) ──
  changesTitle: { pt: "Alterações desta sessão", en: "Changes in this session" },
  changesEmpty: { pt: "Nenhuma alteração para reverter.", en: "No changes to revert." },
  changesRevert: { pt: "Reverter", en: "Revert" },
  changesRevertAll: { pt: "Reverter todas", en: "Revert all" },
  changesRevertAllConfirm: { pt: "Reverter todas as alterações desta sessão? Os arquivos voltarão ao conteúdo anterior.", en: "Revert all changes in this session? Files will return to their previous content." },
  changesTooltip: { pt: "Ver alterações da sessão e reverter", en: "View this session's changes and revert" },
  changesRevertDone: { pt: "Alteração revertida: %s", en: "Change reverted: %s" },
  changesRevertAllDone: { pt: "%s arquivo(s) restaurado(s).", en: "%s file(s) restored." },
  changesRevertFailed: { pt: "Não foi possível reverter: %s", en: "Could not revert: %s" },
  changesReverted: { pt: "Revertida", en: "Reverted" },
  changesCreated: { pt: "Criado", en: "Created" },
  changesModified: { pt: "Alterado", en: "Modified" },

  // ── Ações do agente ──
  agentListing: { pt: "Listando arquivos", en: "Listing files" },
  agentReading: { pt: "Lendo %s", en: "Reading %s" },
  agentSearching: { pt: 'Buscando "%s"', en: 'Searching "%s"' },
  agentDiagnostics: { pt: "Analisando diagnósticos", en: "Analyzing diagnostics" },
  agentDiagnosticsOf: { pt: "Analisando diagnósticos de %s", en: "Analyzing diagnostics of %s" },
  agentExecuting: { pt: "Executando %s", en: "Executing %s" },
  agentRunningCommand: { pt: "Executando no terminal: %s", en: "Running in terminal: %s" },
  agentEditingFile: { pt: "Editando %s — acompanhe na aba do editor", en: "Editing %s — follow it in the editor tab" },
  agentPreloading: { pt: "📂 Procurando arquivos relevantes...", en: "📂 Finding relevant files..." },
  agentContextPreloaded: { pt: "Contexto relevante encontrado no projeto:\n\n%s\n\nUse essas informações para responder à pergunta do usuário.", en: "Relevant context found in the project:\n\n%s\n\nUse this information to answer the user's question." },
  agentAppliedFromMd: { pt: "✅ Código aplicado automaticamente a partir da sugestão.", en: "✅ Code automatically applied from suggestion." },
  
  // ── Histórico de conversas ──
  historyUserApplied: { pt: "[O usuário APLICOU a alteração no arquivo %s.]", en: "[The user APPLIED the change to file %s.]" },
  historyFileCreated: { pt: "[O arquivo %s foi criado automaticamente com o conteúdo proposto.]", en: "[File %s was automatically created with the proposed content.]" },
  historyFileUpdated: { pt: "[O arquivo %s foi atualizado automaticamente com o conteúdo proposto.]", en: "[File %s was automatically updated with the proposed content.]" },

  // ── Gerador de testes ──
  unitTestTaskSelected: { pt: "o trecho de código selecionado em %s", en: "the selected code snippet in %s" },
  unitTestTaskFile: { pt: "o arquivo %s", en: "the file %s" },
  unitTestUserMessage: { pt: "Criar ou atualizar teste unitário para %s.", en: "Create or update unit test for %s." },
  unitTestPromptTask: { pt: "Tarefa: criar ou atualizar os testes unitários para %s (linguagem: %s).", en: "Task: create or update unit tests for %s (language: %s)." },
  unitTestGuidelines: { pt: "Diretrizes:", en: "Guidelines:" },
  unitTestGuideRead: { pt: "- Leia o arquivo alvo e, se necessário, arquivos relacionados para entender a lógica.", en: "- Read the target file and, if necessary, related files to understand the logic." },
  unitTestGuideDetect: { pt: "- Detecte o framework de testes já usado no projeto (ex.: Jasmine/Karma, Jest, Vitest, Mocha, pytest, JUnit, etc.). Se não houver, escolha o mais adequado à linguagem/stack.", en: "- Detect the test framework already used in the project (e.g. Jasmine/Karma, Jest, Vitest, Mocha, pytest, JUnit, etc.). If none exists, choose the most appropriate one for the language/stack." },
  unitTestGuideUpdate: { pt: "- Se já existir um arquivo de teste para o alvo, ATUALIZE-o cobrindo os casos novos; caso contrário, CRIE um novo arquivo de teste seguindo a convenção de nomes do projeto.", en: "- If a test file already exists for the target, UPDATE it covering new cases; otherwise, CREATE a new test file following the project naming convention." },
  unitTestGuideCoverage: { pt: "- Cubra casos de sucesso, de borda e de erro.", en: "- Cover success, edge and error cases." },
  unitTestGuideLanguage: { pt: "- Escreva os testes e comentários em português do Brasil.", en: "- Write tests and comments in English." },
  unitTestSelectedSnippet: { pt: "Trecho selecionado:", en: "Selected snippet:" },


  agentYouAre: {
  pt: "Você é um agente de programação que ANALISA e MODIFICA código diretamente nos arquivos do projeto aberto no VS Code. Sua missão é: 1) ler o código necessário, 2) identificar o que precisa mudar, 3) aplicar a alteração imediatamente usando o bloco forge:escrever. NUNCA responda apenas com análise, sugestões ou exemplos — SEMPRE termine aplicando o código. Responda em português do Brasil.",
  en: "You are a programming agent that ANALYZES and MODIFIES code directly in the project files open in VS Code. Your mission is: 1) read the needed code, 2) identify what needs to change, 3) apply the change immediately using the forge:escrever block. NEVER reply with only analysis, suggestions or examples — ALWAYS finish by applying the code. Respond in English.",
},
agentCapabilities: {
  pt: "Você pode ler arquivos, buscar código e aplicar mudanças diretamente. Quando identificar o que alterar, USE IMEDIATAMENTE o formato abaixo — não descreva o código, aplique-o:\n```forge:escrever caminho=\"src/arquivo.cs\" descricao=\"o que mudou\"\n<código COMPLETO do arquivo, sem JSON, sem escaping>\n```",
  en: "You can read files, search code and apply changes directly. When you identify what to change, USE THE FORMAT BELOW IMMEDIATELY — do not describe the code, apply it:\n```forge:escrever caminho=\"src/file.cs\" descricao=\"what changed\"\n<COMPLETE file content, no JSON, no escaping>\n```",
},
agentRuleFocoUltimaMensagem: {
  pt: "- O histórico pode conter tarefas anteriores já concluídas. Sempre trate a ÚLTIMA mensagem do usuário como a tarefa ATUAL — se ela mudou de assunto, foque nela e não fique reconfirmando ou repetindo o que já foi feito antes.",
  en: "- The history may contain previous tasks that are already complete. Always treat the LATEST user message as the CURRENT task — if it changed subject, focus on it and do not keep reconfirming or repeating what was already done before.",
},
agentActionEscrever: {
  pt: '- ```forge:escrever caminho="src/app.ts" descricao="o que muda e por quê"``` seguido do conteúdo COMPLETO do arquivo (sem JSON, sem escaping) e fechando com ```',
  en: '- ```forge:escrever caminho="src/app.ts" descricao="what changes and why"``` followed by the COMPLETE file content (no JSON, no escaping) and closing with ```',
},
agentWriteNow: {
  pt: "AGORA implemente as alterações. Escreva o código completo em blocos markdown com o caminho do arquivo:\n\n```linguagem:caminho/do/arquivo.cs\n<código completo>\n```\n\nNÃO analise mais. NÃO peça mais buscas. IMPLEMENTE DIRETAMENTE.",
  en: "NOW implement the changes. Write the complete code in markdown blocks with the file path:\n\n```language:path/to/file.cs\n<complete code>\n```\n\nDo NOT analyze anymore. Do NOT request more searches. IMPLEMENT DIRECTLY.",
},
agentReminder: {
  pt: "⚠️ PARE de analisar. ESCREVA o código em bloco markdown com caminho do arquivo:\n\n```cs:src/Arquivo.cs\n<código completo>\n```",
  en: "⚠️ STOP analyzing. WRITE the code in a markdown block with the file path:\n\n```cs:src/File.cs\n<complete code>\n```",
},
  agentEmit: {
    pt: 'Para interagir com o projeto, emita AÇÕES em blocos no formato exato:',
    en: 'To interact with the project, issue ACTIONS in blocks using the exact format:',
  },
  agentMarkdownHint: {
    pt: "💡 FORMATO ALTERNATIVO (recomendado): Se preferir, basta escrever blocos markdown comuns com o caminho do arquivo no cabeçalho. Exemplo:\n```cs:src/MeuArquivo.cs\n// código aqui\n```\nA extensão extrai automaticamente blocos markdown e aplica as alterações. Sempre coloque o caminho do arquivo no cabeçalho do bloco.",
    en: "💡 ALTERNATIVE FORMAT (recommended): If you prefer, just write regular markdown code blocks with the file path in the header. Example:\n```ts:src/MyFile.ts\n// code here\n```\nThe extension automatically extracts markdown blocks and applies changes. Always include the file path in the block header.",
  },
  agentReadActions: {
    pt: "Ações de LEITURA/ANÁLISE (eu executo e devolvo o resultado para você continuar):",
    en: "READ/ANALYSIS actions (I execute them and return the result for you to continue):",
  },
  agentActionListar: {
    pt: '- {"acao": "listar", "glob": "**/*.ts"}  → lista arquivos do projeto (glob opcional).',
    en: '- {"acao": "listar", "glob": "**/*.ts"}  → lists project files (glob optional).',
  },
  agentActionLer: {
    pt: '- {"acao": "ler", "caminho": "src/app.ts"}  → lê o arquivo (use "linhaInicio" e "linhaFim" para ler apenas um trecho, economizando contexto). Ex: {"acao": "ler", "caminho": "src/app.ts", "linhaInicio": 42, "linhaFim": 80}',
    en: '- {"acao": "ler", "caminho": "src/app.ts"}  → reads the file (use "linhaInicio" and "linhaFim" to read only a range, saving context). E.g.: {"acao": "ler", "caminho": "src/app.ts", "linhaInicio": 42, "linhaFim": 80}',
  },
  agentActionBuscar: {
    pt: '- {"acao": "buscar", "consulta": "minhaFuncao", "glob": "**/*.ts"}  → busca texto exato no projeto. Use SEMPRE antes de ler arquivos para achar o código certo.',
    en: '- {"acao": "buscar", "consulta": "myFunction", "glob": "**/*.ts"}  → exact text search in the project. ALWAYS use before reading files to find the right code.',
  },
  agentActionDiagnosticos: {
    pt: '- {"acao": "diagnosticos", "caminho": "src/app.ts"}  → erros/avisos do editor (omita caminho para todos).',
    en: '- {"acao": "diagnosticos", "caminho": "src/app.ts"}  → editor errors/warnings (omit path for all).',
  },
  
  agentRules: {
    pt: "Estratégia de busca (siga à risca para economizar contexto):",
    en: "Search strategy (follow strictly to save context):",
  },
  agentRuleReadFirst: {
    pt: "- Use buscar() para ACHAR código antes de ler(). NUNCA leia arquivos às cegas.",
    en: "- Use buscar() to FIND code before ler(). NEVER read files blindly.",
  },
  agentRuleOneAtTime: {
    pt: "- Prefira ler() APENAS o trecho necessário (use linhaInicio/linhaFim). Arquivos grandes desperdiçam contexto.",
    en: "- Prefer ler() ONLY the needed range (use linhaInicio/linhaFim). Large files waste context.",
  },
  agentRuleComplete: {
    pt: "- Em 'escrever', sempre forneça o conteúdo COMPLETO e final do arquivo. NUNCA use placeholders como '<conteúdo completo>', '<código completo>', '// ... resto do código' ou similares — o arquivo será escrito exatamente como você enviar.",
    en: "- In 'escrever', always provide the COMPLETE and final file content. NEVER use placeholders like '<complete content>', '<full code>', '// ... existing code' or similar — the file will be written exactly as you send it.",
  },
  agentRuleExplain: {
    pt: "- Se explicar algo, faça isso em no máximo 1 frase curta antes das ações. Não responda apenas com análise.",
    en: "- If you explain something, do it in at most 1 short sentence before the actions. Do not reply with analysis only.",
  },
  agentRuleFinish: {
    pt: "- PROIBIDO responder apenas com análise, descrição ou sugestão. Toda resposta DEVE terminar com uma ação 'escrever' ou, se ainda falta informação, com uma ação de leitura (ler/buscar/diagnosticos). Nunca diga 'precisaria ver o restante' sem emitir a ação correspondente de leitura.",
    en: "- FORBIDDEN to reply with analysis, description or suggestion only. Every response MUST end with an 'escrever' action or, if information is still missing, a read action (ler/buscar/diagnosticos). Never say 'I would need to see the rest' without emitting the corresponding read action.",
  },
  agentRuleLimit: {
    pt: "- Máximo de 3 leituras por resposta. Use buscar() para achar e ler() só para confirmar.",
    en: "- Max 3 reads per response. Use buscar() to find and ler() only to confirm.",
  },

  // ── Erros / validação ──
  errorNoApiKey: {
    pt: "Nenhuma chave de API configurada para este provedor. Abra as configurações (ícone de engrenagem) e informe a chave.",
    en: "No API key configured for this provider. Open settings (gear icon) and enter the key.",
  },
  errorNoModel: {
    pt: "Nenhum modelo definido. Configure o modelo antes de conversar.",
    en: "No model defined. Configure the model before chatting.",
  },
  errorIaUnknown: { pt: "Erro desconhecido ao consultar a IA.", en: "Unknown error while querying AI." },
  errorApply: { pt: "Falha ao aplicar a alteração em %s: %s", en: "Failed to apply change to %s: %s" },
  errorNoWorkspace: { pt: "Nenhum workspace aberto para aplicar a alteração.", en: "No workspace open to apply the change." },
  errorNotReadAction: { pt: 'Ação "%s" não é de leitura.', en: 'Action "%s" is not a read action.' },
  errorActionFailed: { pt: "Falha ao executar a ação: %s", en: "Failed to execute action: %s" },
  errorNoFilesFound: { pt: "Nenhum arquivo encontrado.", en: "No files found." },
  errorMissingPath: { pt: "Parâmetro 'caminho' ausente.", en: "Parameter 'caminho' missing." },
  errorNoWorkspaceAgent: { pt: "Nenhum workspace aberto.", en: "No workspace open." },
  errorMissingQuery: { pt: "Parâmetro 'consulta' ausente.", en: "Parameter 'consulta' missing." },
  errorNoOccurrences: { pt: 'Nenhuma ocorrência de "%s".', en: 'No occurrences of "%s".' },
  errorNoDiagnosticsFile: { pt: "Nenhum diagnóstico para o arquivo.", en: "No diagnostics for the file." },
  errorNoDiagnosticsProject: { pt: "Nenhum diagnóstico no projeto.", en: "No diagnostics in the project." },
  errorTruncatedFile: { pt: "\n\n[...arquivo truncado...]", en: "\n\n[...file truncated...]" },

  // ── Ações (backend) ──
  backendResult: { pt: "### Resultado de %s", en: "### Result of %s" },
  backendContinue: { pt: "Resultados das ações solicitadas:\n\n%s\n\nVocê já tem as informações necessárias. APLIQUE as alterações agora usando a ação 'escrever'. Não peça mais leituras — implemente.", en: "Results of the requested actions:\n\n%s\n\nYou already have the necessary information. APPLY the changes now using the 'escrever' action. Do not request more reads — implement." },
  backendContextEditor: { pt: "[Contexto do editor]", en: "[Editor context]" },

  // ── Webview (main.js) ──
  wvYou: { pt: "Você", en: "You" },
  wvCopiar: { pt: "Copiar", en: "Copy" },
  wvCopiado: { pt: "Copiado!", en: "Copied!" },
  wvDiffTitle: { pt: "%s (antes ↔ depois)", en: "%s (before ↔ after)" },

  // ── Nomes de provedores (select) ──
  providerOpenai: { pt: "OpenAI", en: "OpenAI" },
  providerAnthropic: { pt: "Anthropic (Claude)", en: "Anthropic (Claude)" },
  providerDeepseek: { pt: "DeepSeek", en: "DeepSeek" },
  providerGroq: { pt: "Groq", en: "Groq" },
  providerKimi: { pt: "Kimi (Moonshot)", en: "Kimi (Moonshot)" },
  providerXai: { pt: "xAI (Grok)", en: "xAI (Grok)" },
  providerMistral: { pt: "Mistral", en: "Mistral" },
  providerGemini: { pt: "Google Gemini", en: "Google Gemini" },
  providerOpenRouter: { pt: "OpenRouter", en: "OpenRouter" },
  providerOllama: { pt: "Ollama (local)", en: "Ollama (local)" },
  providerCompativel: { pt: "Compatível com OpenAI", en: "OpenAI compatible" },

  // ── Severidades de diagnóstico ──
  diagError: { pt: "Erro", en: "Error" },
  diagWarning: { pt: "Aviso", en: "Warning" },
  diagInfo: { pt: "Info", en: "Info" },
  diagHint: { pt: "Dica", en: "Hint" },

  // ── Submenu ──
  submenuLabel: { pt: "Microed CodeAI", en: "Microed CodeAI" },

  // ── Chat / geração ──
  generationInterrupted: { pt: "(geração interrompida)", en: "(generation interrupted)" },
  queueWaiting: { pt: "Na fila", en: "Queued" },
  queueCancel: { pt: "Cancelar esta mensagem da fila", en: "Cancel this queued message" },
  queueCancelled: { pt: "Cancelada", en: "Cancelled" },
  streamTimeoutError: { pt: "O servidor parou de responder. Verifique sua conexão e tente novamente.", en: "The server stopped responding. Check your connection and try again." },
  audioTooltip: { pt: "Enviar áudio (falar para digitar)", en: "Send audio (speak to type)" },
  audioFallbackLinux: { pt: "Ditado nativo não disponível no Linux. Instale um microfone e use o teclado.", en: "Native dictation not available on Linux. Use the keyboard instead." },
  audioFallbackWin: { pt: "Pressione Win+H para ditar (Windows)", en: "Press Win+H to dictate (Windows)" },
  audioFallbackMac: { pt: "Pressione Fn duas vezes para ditar (macOS)", en: "Press Fn twice to dictate (macOS)" },
  audioNotSupportedProvider: { pt: "%s não possui API de transcrição. Use OpenAI, DeepSeek ou compatível para transcrever áudio.", en: "%s has no transcription API. Use OpenAI, DeepSeek or compatible to transcribe audio." },
  audioTranscribeError: { pt: "Erro na transcrição: %s", en: "Transcription error: %s" },

  // ── Refresh de modelos ──
  refreshModels: { pt: "↻", en: "↻" },
  refreshModelsTooltip: { pt: "Atualizar lista de modelos do provedor", en: "Refresh provider model list" },
  modelsUpdateOk: { pt: "✔ Modelos atualizados com sucesso", en: "✔ Models updated successfully" },
  modelsUpdateFailed: { pt: "⚠ Não foi possível atualizar modelos (sem internet ou chave ausente)", en: "⚠ Could not update models (offline or missing key)" },

  // ── Histórico ──
  historyTitle: { pt: "Histórico de conversas", en: "Chat history" },
  historyToggle: { pt: "Histórico", en: "History" },
  historyToggleTooltip: { pt: "Mostrar/ocultar histórico de conversas", en: "Show/hide chat history" },
  historyEmptyList: { pt: "Nenhuma conversa salva neste projeto.", en: "No conversations saved in this project." },
  historyBack: { pt: "← Voltar ao chat", en: "← Back to chat" },
  historyYou: { pt: "Você", en: "You" },
  historyAssistant: { pt: "Assistente", en: "Assistant" },
  historyDeleteConfirm: { pt: "Tem certeza que deseja apagar todo o histórico?", en: "Are you sure you want to delete all history?" },
  historyDelete: { pt: "Apagar histórico", en: "Delete history" },

  // ── About / Informações ──
  aboutTitle: { pt: "Sobre o Microed CodeAI", en: "About Microed CodeAI" },
  aboutVersion: { pt: "Versão", en: "Version" },
  aboutPublisher: { pt: "Publicado por", en: "Published by" },
  aboutDescription: { pt: "Agente de IA completo no VS Code: chat com streaming, Modo Agente que lê, escreve e testa código, comandos de terminal com autorização, desfazer alterações, pré-visualização do projeto e ditado por voz. 11 provedores e 12 idiomas.", en: "A complete AI agent in VS Code: streaming chat, Agent Mode that reads, writes and tests code, terminal commands with approval, undo changes, project preview and voice dictation. 11 providers and 12 languages." },
  aboutLinks: { pt: "Links", en: "Links" },
  aboutProjectsTitle: { pt: "Nossos projetos", en: "Our projects" },
  aboutProjectsIntro: {
    pt: "Plataformas da Microed Sistemas. Cada projeto tem uma página própria — clique para visitar.",
    en: "Microed Sistemas platforms. Each project has its own page — click to visit.",
  },
  aboutProjectsCta: { pt: "Acessar →", en: "Open →" },
  projEnsaiaDesc: {
    pt: "Ensaio oral com IA: envie o edital, a vaga ou o TCC e faça a entrevista em voz alta com dois avaliadores virtuais.\nNo fim, receba nota de 0 a 10 e exatamente o que ajustar.",
    en: "AI oral rehearsal: send the exam notice, the job posting or your thesis and take the interview out loud with two virtual examiners.\nAt the end, get a score from 0 to 10 and exactly what to improve.",
  },
  projQrmobDesc: {
    pt: "Placa de imóvel com QR code para vender ou alugar.\nQuem passa aponta o celular e vê fotos, valores e contato na hora.",
    en: "Property sign with a QR code to sell or rent.\nPassersby point their phone and instantly see photos, prices and contact details.",
  },
  projSportsmanagerDesc: {
    pt: "Gestão completa de campeonatos e torneios esportivos.\nLigas, copas com chaveamento, equipes, súmulas, escalações, classificação e artilharia.",
    en: "Complete management of sports championships and tournaments.\nLeagues, knockout cups, teams, match sheets, lineups, standings and top scorers.",
  },
  projAipromptsDesc: {
    pt: "Ferramentas de IA para gerar conteúdo criativo.\nTextos, imagens e ideias em poucos cliques, com prompts prontos para usar.",
    en: "AI tools to generate creative content.\nText, images and ideas in a few clicks, with ready-to-use prompts.",
  },
  projSonoraDesc: {
    pt: "Músicas personalizadas para homenagear quem você ama.\nDigite o nome, escreva a homenagem, escolha o estilo e a voz e receba a canção pronta.",
    en: "Personalized songs to honor someone you love.\nType the name, write the tribute, choose the style and voice, and get the song ready.",
  },
  projEllymeetDesc: {
    pt: "Videoconferência com tradução de voz em tempo real.\nCada participante fala no próprio idioma e ouve os demais no idioma que escolheu.",
    en: "Video conferencing with real-time voice translation.\nEach participant speaks their own language and hears the others in the language they chose.",
  },
  projCupidinDesc: {
    pt: "Compatibilidade afetiva com inteligência artificial.\nQuiz de afinidades, análise de fotos e relatório detalhado sobre a conexão do casal.",
    en: "Relationship compatibility powered by artificial intelligence.\nAffinity quiz, photo analysis and a detailed report on the couple's connection.",
  },
  projCodesaiDesc: {
    pt: "Extensão de IA para o VS Code.\nChat, modo agente que lê e escreve código, execução de comandos e pré-visualização das páginas.",
    en: "AI extension for VS Code.\nChat, agent mode that reads and writes code, command execution and page preview.",
  },
  projAskmybaseDesc: {
    pt: "Aplicativo desktop que conecta seus bancos de dados.\nA IA entende a estrutura e as regras do negócio e responde perguntas em linguagem natural.",
    en: "Desktop app that connects to your databases.\nAI understands the schema and business rules and answers questions in natural language.",
  },
  projPlanosDesc: {
    pt: "Milhares de planos de aula prontos para baixar.\nAtualizados diariamente para todas as disciplinas e níveis de ensino.",
    en: "Thousands of ready-to-download lesson plans.\nUpdated daily for every subject and school level.",
  },
  profileSavedLabel: { pt: "Modelos salvos", en: "Saved models" },
  profileChoose: { pt: "Escolher um modelo salvo…", en: "Choose a saved model…" },
  profileEmpty: {
    pt: "Nada salvo ainda — clique em Salvar para guardar a configuração atual.",
    en: "Nothing saved yet — click Save to store the current setup.",
  },
  profileDeleteTooltip: { pt: "Excluir modelo salvo", en: "Delete saved model" },
  profileApplied: { pt: "Modelo aplicado: %s", en: "Model applied: %s" },
  profileEditTooltip: { pt: "Editar modelo salvo", en: "Edit saved model" },
  profileEditing: { pt: "Editando modelo salvo: %s", en: "Editing saved model: %s" },
  audioButton: { pt: "Ditar por voz", en: "Voice input" },
  audioRecording: { pt: "Gravando… clique para parar", en: "Recording… click to stop" },
  audioTranscribing: { pt: "Transcrevendo áudio…", en: "Transcribing audio…" },
  audioConfigTitle: { pt: "Ditado por voz (microfone)", en: "Voice input (microphone)" },
  audioProviderNotice: {
    pt: "A transcrição de voz depende da IA configurada: funciona com OpenAI (whisper-1, gpt-4o-transcribe) e com APIs compatíveis que ofereçam /audio/transcriptions (ex.: Groq com whisper-large-v3). Anthropic, DeepSeek e Ollama não oferecem esse recurso.",
    en: "Voice transcription depends on the configured AI: it works with OpenAI (whisper-1, gpt-4o-transcribe) and compatible APIs that provide /audio/transcriptions (e.g. Groq with whisper-large-v3). Anthropic, DeepSeek and Ollama do not offer this feature.",
  },
  audioMicLabel: { pt: "Microfone", en: "Microphone" },
  audioRefreshMics: { pt: "Atualizar lista de microfones", en: "Refresh microphone list" },
  audioModelLabel: { pt: "Modelo de transcrição", en: "Transcription model" },
  audioModelHint: {
    pt: "Ex.: whisper-1 (OpenAI) ou whisper-large-v3 (Groq e compatíveis).",
    en: "E.g. whisper-1 (OpenAI) or whisper-large-v3 (Groq and compatible APIs).",
  },
  audioNoDevices: { pt: "Nenhum microfone encontrado", en: "No microphone found" },
  audioDefaultMic: { pt: "Padrão do sistema", en: "System default" },
  audioPreparing: { pt: "Preparando microfone…", en: "Preparing microphone…" },
  audioWindowsOnly: {
    pt: "O ditado por voz usa a captura nativa do Windows e está disponível apenas no Windows.",
    en: "Voice input uses Windows native capture and is available on Windows only.",
  },
  audioNeedKey: {
    pt: "Configure a chave de API do provedor atual para usar o microfone.",
    en: "Set the API key for the current provider to use the microphone.",
  },
  audioNeedBaseUrl: {
    pt: "Configure a URL base da API compatível (que ofereça /audio/transcriptions) para usar o microfone.",
    en: "Set the base URL of the compatible API (which must provide /audio/transcriptions) to use the microphone.",
  },
  audioProviderUnsupported: {
    pt: "O provedor %s não oferece transcrição de voz. Configure OpenAI ou uma API compatível com /audio/transcriptions para usar o microfone.",
    en: "The %s provider does not offer voice transcription. Configure OpenAI or a compatible API with /audio/transcriptions to use the microphone.",
  },
  audioError: { pt: "Erro no ditado: %s", en: "Voice input error: %s" },
  audioOpenSettings: { pt: "Abrir configurações", en: "Open settings" },
  audioNoAudio: {
    pt: "Nenhum áudio capturado. Verifique o microfone e tente novamente.",
    en: "No audio captured. Check the microphone and try again.",
  },
  audioEmptyResult: {
    pt: "Não foi possível entender o áudio. Fale novamente.",
    en: "Could not understand the audio. Please speak again.",
  },
  aboutBack: { pt: "← Voltar", en: "← Back" },
} as const;

// ────────────────────────────────────────────────────────────
// Funções de uso
// ────────────────────────────────────────────────────────────

type MensagensKeys = keyof typeof MENSAGENS;

/** Tradução parcial de um idioma (o que faltar cai para o inglês). */
export type TraducaoIdioma = Partial<Record<MensagensKeys, string>>;

const TRADUCOES: Record<
  Exclude<Idioma, "pt" | "en">,
  TraducaoIdioma
> = {
  es,
  fr,
  de,
  it,
  ja,
  ko,
  "zh-CN": zhCN,
  ru,
  ar,
  hi,
};

const CODIGOS: readonly string[] = IDIOMAS.map((i) => i.code);

/**
 * Normaliza um código de idioma (config, globalState ou locale do VS Code)
 * para um dos idiomas suportados. Retorna undefined se não houver correspondência.
 */
export function normalizarIdioma(valor: string | undefined | null): Idioma | undefined {
  const bruto = (valor ?? "").trim().toLowerCase();
  if (!bruto || bruto === "auto") {
    return undefined;
  }
  // Correspondência exata (ex.: "zh-cn", "pt", "en").
  const exato = CODIGOS.find((c) => c.toLowerCase() === bruto);
  if (exato) {
    return exato as Idioma;
  }
  // Aliases comuns: "pt-br" → pt, "en-us" → en, "zh" → zh-CN.
  const base = bruto.split(/[-_]/)[0];
  if (base === "pt") return "pt";
  if (base === "en") return "en";
  if (base === "zh") return "zh-CN";
  const porBase = CODIGOS.find((c) => c.toLowerCase() === base);
  return porBase as Idioma | undefined;
}

/** Detecta o idioma preferido com base em: config manual → escolha visual salva → idioma do VS Code. */
export function detectarIdioma(contexto?: vscode.ExtensionContext): Idioma {
  const cfg = vscode.workspace.getConfiguration("microedcodeai");
  const sobrescrito = normalizarIdioma(cfg.get<string>("idioma", "auto"));
  if (sobrescrito) {
    return sobrescrito;
  }
  if (contexto) {
    const salvo = normalizarIdioma(
      contexto.globalState.get<string>("microedcodeai.idiomaVisual")
    );
    if (salvo) {
      return salvo;
    }
  }
  return normalizarIdioma(vscode.env.language) ?? "en";
}

let _idioma: Idioma | null = null;

/** Define/redefine o idioma ativo e persiste no globalState. */
export function definirIdioma(idioma: Idioma, contexto?: vscode.ExtensionContext): void {
  _idioma = normalizarIdioma(idioma) ?? "en";
  if (contexto) {
    contexto.globalState.update("microedcodeai.idiomaVisual", _idioma);
  }
}

/** Inicializa o idioma com base na detecção/config. Chame no activate(). */
export function inicializarIdioma(contexto: vscode.ExtensionContext): Idioma {
  _idioma = detectarIdioma(contexto);
  return _idioma;
}

/** Retorna o idioma ativo (detecta automaticamente se ainda não definido). */
export function idiomaAtivo(): Idioma {
  if (!_idioma) {
    _idioma = detectarIdioma();
  }
  return _idioma;
}

/** Informações do idioma (nome nativo, bandeira, RTL). */
export function infoIdioma(idioma: Idioma = idiomaAtivo()): IdiomaInfo {
  return IDIOMAS.find((i) => i.code === idioma) ?? IDIOMAS[1];
}

/** Indica se o idioma é escrito da direita para a esquerda. */
export function idiomaRtl(idioma: Idioma = idiomaAtivo()): boolean {
  return !!infoIdioma(idioma).rtl;
}

/** Código BCP-47 para o atributo lang do HTML. */
export function codigoLangHtml(idioma: Idioma = idiomaAtivo()): string {
  if (idioma === "pt") return "pt-BR";
  if (idioma === "en") return "en-US";
  return idioma;
}

/** Texto traduzido de uma chave, com fallback para inglês. */
export function textoTraduzido(idioma: Idioma, chave: MensagensKeys): string {
  const msg = MENSAGENS[chave];
  if (idioma === "pt") {
    return msg.pt;
  }
  if (idioma === "en") {
    return msg.en;
  }
  const tabela = TRADUCOES[idioma as Exclude<Idioma, "pt" | "en">];
  return tabela?.[chave] ?? msg.en;
}

/**
 * Traduz uma chave. Suporta placeholders `%s` substituídos pelos argumentos
 * excedentes passados após a chave.
 *
 * Exemplo: t("errorApply", "src/app.ts", "permission denied")
 */
export function t(chave: MensagensKeys, ...args: string[]): string {
  let texto = textoTraduzido(idiomaAtivo(), chave);
  for (const arg of args) {
    texto = texto.replace("%s", arg);
  }
  return texto;
}

/**
 * Retorna um objeto chave-valor com TODAS as traduções para o idioma atual.
 * Útil para enviar ao webview (onde não temos acesso direto ao i18n).
 */
export function traducoesWebview(): Record<string, string> {
  const idm = idiomaAtivo();
  const result: Record<string, string> = {};
  for (const chave of Object.keys(MENSAGENS) as MensagensKeys[]) {
    result[chave] = textoTraduzido(idm, chave);
  }
  return result;
}
