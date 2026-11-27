// Núcleo do "modo agente" do Microed CodeAI.
// Define o protocolo de ações (baseado em texto, compatível com qualquer
// provedor), o parser dessas ações e o executor das ações de leitura/análise
// sobre o workspace do VS Code.

import * as vscode from "vscode";
import { t, idiomaAtivo } from "./i18n";

export type TipoAcao =
  | "listar"
  | "ler"
  | "buscar"
  | "diagnosticos"
  | "exec"
  | "escrever";

export interface Acao {
  acao: TipoAcao;
  caminho?: string;
  glob?: string;
  consulta?: string;
  conteudo?: string;
  descricao?: string;
  linhaInicio?: number;
  linhaFim?: number;
  comando?: string;
}

/** Resultado de uma ação de leitura, devolvido ao modelo no loop do agente. */
export interface ResultadoAcao {
  acao: TipoAcao;
  caminho?: string;
  ok: boolean;
  saida: string;
}

const MARCA_INICIO = "```forge:acao";
const LIMITE_BYTES_ARQUIVO = 60_000;
const LIMITE_RESULTADOS_BUSCA = 40;

/** Instrução de sistema simples e direta. */
export function promptAgente(): string {
  const lang = idiomaAtivo() === "pt" ? "pt" : "en";
  if (lang === "en") {
    return `You are a code agent in VS Code. Your job is to implement code changes in the project.

HOW TO READ FILES:
You can request to read files using this format:
\`\`\`forge:acao
{"acao": "ler", "caminho": "src/file.cs"}
\`\`\`
The system will show you the file content so you can make changes.

You can also search text: {"acao": "buscar", "consulta": "text", "glob": "**/*.cs"}
And list files: {"acao": "listar", "glob": "**/*.cs"}

HOW TO WRITE FILES:
After reviewing the code, output the modified file as a markdown code block with the file path:
\`\`\`cs:src/File.cs
// COMPLETE file content here
\`\`\`

HOW TO RUN TERMINAL COMMANDS:
To install dependencies, run scripts or tests, request execution with:
\`\`\`forge:acao
{"acao": "exec", "comando": "npm install"}
\`\`\`
The system will ask for confirmation (or run directly, depending on settings) and return the output.
- Long-running commands (npm run dev, vite, etc.) are started in the integrated terminal; you don't receive continuous output.
- Run commands from the project root.
- If the user asks to install dependencies, run the project or execute something, do NOT claim you have no terminal access: use the exec action above.
- When creating a project that needs dependencies, emit the file writes and then the exec action with "npm install" (same response or the next one).

RULES:
- ALWAYS read relevant files before modifying them
- ALWAYS provide the COMPLETE file content, never placeholders
- NEVER use '<complete content>', '// ... rest of code', or similar placeholders
- If multiple files need changes, output ALL of them
- Explain your changes briefly before the code blocks
- DON'T just analyze — IMPLEMENT the changes`;
  }
  return `Você é um agente de código no VS Code. Seu trabalho é implementar alterações no código do projeto.

COMO LER ARQUIVOS:
Você pode solicitar a leitura de arquivos usando este formato:
\`\`\`forge:acao
{"acao": "ler", "caminho": "src/arquivo.cs"}
\`\`\`
O sistema mostrará o conteúdo para você analisar e modificar.

Também pode buscar texto: {"acao": "buscar", "consulta": "texto", "glob": "**/*.cs"}
E listar arquivos: {"acao": "listar", "glob": "**/*.cs"}

COMO ESCREVER ARQUIVOS:
Após revisar o código, envie o arquivo modificado como bloco markdown com o caminho:
\`\`\`cs:src/Arquivo.cs
// conteúdo COMPLETO do arquivo aqui
\`\`\`

COMO EXECUTAR COMANDOS NO TERMINAL:
Para instalar dependências, rodar scripts ou testes, solicite a execução assim:
\`\`\`forge:acao
{"acao": "exec", "comando": "npm install"}
\`\`\`
O sistema pedirá confirmação (ou executará direto, conforme a configuração) e devolverá a saída.
- Comandos que ficam em execução (npm run dev, vite, etc.) são iniciados no terminal integrado; você não recebe a saída contínua.
- Execute comandos a partir da raiz do projeto.
- Se o usuário pedir para instalar dependências, rodar o projeto ou executar algo, NÃO diga que não tem acesso ao terminal: use a ação exec descrita acima.
- Ao criar um projeto que precisa de dependências, envie as escritas dos arquivos e, logo depois, a ação exec com "npm install" (na mesma resposta ou na resposta seguinte).

REGRAS:
- Leia SEMPRE os arquivos relevantes antes de modificar
- Forneça SEMPRE o arquivo COMPLETO, nunca use placeholders
- NUNCA use '<conteúdo completo>', '// ... resto do código' ou similares
- Se múltiplos arquivos precisam de alteração, envie TODOS
- Explique suas alterações brevemente antes dos blocos de código
- NÃO apenas analise — IMPLEMENTE as alterações`;
}

// Canal de log dedicado — permite ver no Output do VS Code quando um bloco
// de ação vem malformado do modelo, em vez de falhar silenciosamente.
let _canalLog: vscode.OutputChannel | undefined;
function logAgente(msg: string): void {
  if (!_canalLog) {
    _canalLog = vscode.window.createOutputChannel("Microed CodeAI (agente)");
  }
  _canalLog.appendLine(`[${new Date().toISOString()}] ${msg}`);
}

/** Extrai atributos tipo caminho="..." descricao="..." de uma linha de cabeçalho. */
function extrairAtributos(linha: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regexAttr = /(\w+)\s*=\s*"([^"]*)"/g;
  let m: RegExpExecArray | null;
  while ((m = regexAttr.exec(linha)) !== null) {
    attrs[m[1]] = m[2];
  }
  return attrs;
}

/**
 * Extrai todas as ações presentes no texto de uma resposta do modelo.
 *
 * Duas sintaxes são suportadas:
 * - ```forge:acao { JSON } ```          → ações de leitura/análise (parâmetros simples)
 * - ```forge:escrever caminho="..." descricao="..."\n<código bruto>```
 *                                        → ação de escrita (código NUNCA fica dentro de JSON,
 *                                          pra não quebrar com aspas/quebras de linha reais)
 */
export function extrairAcoes(texto: string): Acao[] {
  const acoes: Acao[] = [];

  // 1) Ações de leitura/análise: formato JSON (parâmetros simples, seguro)
  const regexJson = /```forge:acao\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = regexJson.exec(texto)) !== null) {
    const bruto = m[1].trim();
    try {
      const obj = JSON.parse(bruto);
      if (obj && typeof obj.acao === "string") {
        if (obj.acao === "escrever") {
          logAgente(
            `AVISO: modelo emitiu escrita no formato JSON antigo (ignorado). ` +
            `Verifique se agentActionEscreverExample no i18n.ts foi atualizado para o formato forge:escrever.\n---\n${bruto.slice(0, 300)}\n---`
          );
        } else {
          acoes.push(obj as Acao);
        }
      }
    } catch (e) {
      logAgente(`Bloco forge:acao malformado (JSON inválido): ${(e as Error).message}\n---\n${bruto}\n---`);
    }
  }

  // 2) Ações de escrita: formato de bloco (código bruto, sem escaping JSON)
  const regexEscrita = /```forge:escrever\s+([^\n`]*)\n([\s\S]*?)```/g;
  while ((m = regexEscrita.exec(texto)) !== null) {
    const attrs = extrairAtributos(m[1]);
    const conteudo = m[2].replace(/\n$/, ""); // remove só a última quebra antes de ```
    if (attrs.caminho) {
      acoes.push({
        acao: "escrever",
        caminho: attrs.caminho,
        descricao: attrs.descricao ?? "",
        conteudo,
      });
    } else {
      logAgente(`Bloco forge:escrever sem atributo caminho:\n${m[1]}`);
    }
  }

  return acoes;
}

/** Remove os blocos de ação do texto, deixando apenas a parte legível.
 *  Com `incluirBlocosArquivo`, remove também os blocos markdown de arquivo
 *  (ex.: ```cs:src/Arquivo.cs ... ```) — o código é exibido na aba do editor,
 *  não no chat. */
export function removerBlocosAcao(texto: string, incluirBlocosArquivo = false): string {
  let limpo = texto
    .replace(/```forge:acao\s*[\s\S]*?```/g, "")
    .replace(/```forge:escrever[^\n]*\n[\s\S]*?```/g, "");
  if (incluirBlocosArquivo) {
    limpo = limpo.replace(/```[\w+#.-]+:\S+[^\n]*\n[\s\S]*?```/g, "");
  }
  return limpo.trim();
}

/** Fallback: extrai blocos de código markdown e converte em ações escrever.
 *  Detecta caminhos em cabeçalhos, comentários e texto ao redor. */
export function extrairAcoesMarkdown(texto: string): Acao[] {
  const acoes: Acao[] = [];
  const caminhosNoTexto = [...texto.matchAll(/(?:em|no|do|arquivo|file|path|caminho)[:\s]+([^\s,;\n]{2,200}\.(?:cs|ts|js|py|java|go|rs|rb|php|cpp|c|h|csproj|json|xml|yaml|yml|css|html|sql))/gi)];
  const caminhosUnicos = [...new Set(caminhosNoTexto.map(m => m[1]))];

  // Estratégia 1: ```linguagem:caminho
  const regex = /```([\w+#.-]+):(\S+)\s*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(texto)) !== null) {
    // Blocos de ação internos (```forge:acao / ```forge:escrever) NÃO são arquivos.
    if (m[1].toLowerCase() === "forge") {
      continue;
    }
    // Só aceita caminhos que pareçam arquivos (com extensão), removendo sufixos #L1-L20.
    const caminho = m[2].replace(/#.*$/, "");
    if (!/\.\w+$/.test(caminho)) {
      continue;
    }
    const conteudo = m[3].trim();
    if (conteudo.length > 10) {
      acoes.push({ acao: "escrever", caminho, conteudo, descricao: "Aplicado automaticamente" });
    }
  }

  // Estratégia 2: ```linguagem (sem caminho) — associa com caminhos mencionados no texto
  if (acoes.length === 0) {
    const regex2 = /```(\w+)\s*\n([\s\S]*?)```/g;
    let idxCaminho = 0;
    while ((m = regex2.exec(texto)) !== null) {
      const conteudo = m[2].trim();
      if (conteudo.length > 10 && idxCaminho < caminhosUnicos.length) {
        acoes.push({ acao: "escrever", caminho: caminhosUnicos[idxCaminho], conteudo, descricao: "Aplicado automaticamente" });
        idxCaminho++;
      }
    }
  }

  // Estratégia 3: código indentado com // arquivo: ou // file: antes
  if (acoes.length === 0) {
    const regex3 = /(?:\/\/|#)\s*(?:arquivo|file|caminho|path):\s*(\S{2,200}\.\w+)\s*\n([\s\S]*?)(?=\n\n(?:[A-Z]|\/\/|#|```)|$)/g;
    while ((m = regex3.exec(texto)) !== null) {
      const conteudo = m[2].trim();
      if (conteudo.length > 10) {
        acoes.push({ acao: "escrever", caminho: m[1], conteudo, descricao: "Aplicado automaticamente" });
      }
    }
  }

  return acoes;
}

export function temMarcaAcao(texto: string): boolean {
  return texto.includes(MARCA_INICIO) || texto.includes("```forge:escrever");
}

function uriDoCaminho(caminho: string): vscode.Uri | undefined {
  const pastas = vscode.workspace.workspaceFolders;
  if (!pastas || pastas.length === 0) {
    return undefined;
  }
  return vscode.Uri.joinPath(pastas[0].uri, caminho);
}

function caminhoRelativo(uri: vscode.Uri): string {
  return vscode.workspace.asRelativePath(uri, false);
}

/** Executa uma ação de leitura/análise e devolve o resultado em texto. */
export async function executarAcaoLeitura(acao: Acao): Promise<ResultadoAcao> {
  try {
    switch (acao.acao) {
      case "listar":
        return await acaoListar(acao);
      case "ler":
        return await acaoLer(acao);
      case "buscar":
        return await acaoBuscar(acao);
      case "diagnosticos":
        return acaoDiagnosticos(acao);
      default:
        return {
          acao: acao.acao,
          ok: false,
          saida: t("errorNotReadAction", acao.acao),
        };
    }
  } catch (e: any) {
    return {
      acao: acao.acao,
      caminho: acao.caminho,
      ok: false,
      saida: t("errorActionFailed", e?.message ?? String(e)),
    };
  }
}

async function acaoListar(acao: Acao): Promise<ResultadoAcao> {
  const glob = acao.glob && acao.glob.trim() ? acao.glob : "**/*";
  const uris = await vscode.workspace.findFiles(
    glob,
    "**/{node_modules,.git,out,dist,.angular}/**",
    400
  );
  const lista = uris.map((u) => caminhoRelativo(u)).sort();
  const saida =
    lista.length === 0
      ? t("errorNoFilesFound")
      : lista.join("\n") + `\n\n(${lista.length} ${IdiomaArquivos(lista.length)})`;
  return { acao: "listar", ok: true, saida };
}

function IdiomaArquivos(n: number): string {
  return n === 1 ? "arquivo" : "arquivos";
}

async function acaoLer(acao: Acao): Promise<ResultadoAcao> {
  if (!acao.caminho) {
    return { acao: "ler", ok: false, saida: t("errorMissingPath") };
  }
  const uri = uriDoCaminho(acao.caminho);
  if (!uri) {
    return { acao: "ler", caminho: acao.caminho, ok: false, saida: t("errorNoWorkspaceAgent") };
  }
  const dados = await vscode.workspace.fs.readFile(uri);
  const linhas = Buffer.from(dados).toString("utf8").split(/\r?\n/);
  let inicio = 0;
  let fim = linhas.length;
  if (typeof acao.linhaInicio === "number" && acao.linhaInicio > 0) {
    inicio = Math.max(0, acao.linhaInicio - 1); // converte 1-based para 0-based
  }
  if (typeof acao.linhaFim === "number" && acao.linhaFim > 0) {
    fim = Math.min(linhas.length, acao.linhaFim);
  }
  const trecho = linhas.slice(inicio, fim);
  // Numera as linhas para referência
  const numerado = trecho.map((l, i) => `${inicio + i + 1}: ${l}`).join("\n");
  const totalLinhas = linhas.length;
  let aviso = "";
  if (fim - inicio < totalLinhas) {
    aviso = `\n\n(${fim - inicio} de ${totalLinhas} linhas — use linhaInicio/linhaFim para ler mais)`;
  }
  return {
    acao: "ler",
    caminho: acao.caminho,
    ok: true,
    saida: numerado + aviso,
  };
}

async function acaoBuscar(acao: Acao): Promise<ResultadoAcao> {
  const consulta = (acao.consulta ?? "").trim();
  if (!consulta) {
    return { acao: "buscar", ok: false, saida: t("errorMissingQuery") };
  }
  const glob = acao.glob && acao.glob.trim() ? acao.glob : "**/*";
  const uris = await vscode.workspace.findFiles(
    glob,
    "**/{node_modules,.git,out,dist,.angular}/**",
    200
  );
  const linhas: string[] = [];
  for (const uri of uris) {
    if (linhas.length >= LIMITE_RESULTADOS_BUSCA) {
      break;
    }
    try {
      const dados = await vscode.workspace.fs.readFile(uri);
      const conteudo = Buffer.from(dados).toString("utf8");
      const partes = conteudo.split(/\r?\n/);
      for (let i = 0; i < partes.length; i++) {
        if (partes[i].includes(consulta)) {
          linhas.push(`${caminhoRelativo(uri)}:${i + 1}: ${partes[i].trim()}`);
          if (linhas.length >= LIMITE_RESULTADOS_BUSCA) {
            break;
          }
        }
      }
    } catch {
      // ignora arquivos binários/ilegíveis
    }
  }
  const saida =
    linhas.length === 0
      ? t("errorNoOccurrences", consulta)
      : linhas.join("\n");
  return { acao: "buscar", ok: true, saida };
}

function acaoDiagnosticos(acao: Acao): ResultadoAcao {
  const niveis = [t("diagError"), t("diagWarning"), t("diagInfo"), t("diagHint")];
  const formatar = (uri: vscode.Uri, ds: readonly vscode.Diagnostic[]) =>
    ds
      .map(
        (d) =>
          `${caminhoRelativo(uri)}:${d.range.start.line + 1}: [${
            niveis[d.severity] ?? "?"
          }] ${d.message}`
      )
      .join("\n");

  if (acao.caminho) {
    const uri = uriDoCaminho(acao.caminho);
    if (!uri) {
      return { acao: "diagnosticos", ok: false, saida: t("errorNoWorkspaceAgent") };
    }
    const ds = vscode.languages.getDiagnostics(uri);
    return {
      acao: "diagnosticos",
      caminho: acao.caminho,
      ok: true,
      saida: ds.length ? formatar(uri, ds) : t("errorNoDiagnosticsFile"),
    };
  }

  const todos = vscode.languages.getDiagnostics();
  const blocos: string[] = [];
  for (const [uri, ds] of todos) {
    if (ds.length > 0) {
      blocos.push(formatar(uri, ds));
    }
  }
  return {
    acao: "diagnosticos",
    ok: true,
    saida: blocos.length ? blocos.join("\n") : t("errorNoDiagnosticsProject"),
  };
}

/** Aplica a escrita de um arquivo (criando-o se necessário) via WorkspaceEdit. */
// Frases que indicam que o modelo gerou um placeholder em vez de código real.
const PLACEHOLDERS = [
  "<conteúdo completo",
  "<código completo",
  "<complete file",
  "<full file",
  "// ... resto do código",
  "// ... existing code",
  "// ... código existente",
  "// TODO: implementar",
  "// TODO: implement",
  "/* ... */",
  "/* conteúdo */",
];

/** Verifica se o conteúdo parece um placeholder gerado pelo modelo, não código real. */
function conteudoParecePlaceholder(conteudo: string): boolean {
  const limpo = conteudo.trim();
  // Muito curto para ser código real de um arquivo
  if (limpo.length < 30) return true;
  const lower = limpo.toLowerCase();
  return PLACEHOLDERS.some(p => lower.includes(p.toLowerCase()));
}

/**
 * Heurística para detectar conteúdo truncado (modelo parou no meio).
 * Serve para permitir reduções legítimas de tamanho — por exemplo, trocar um
 * index.html grande por um enxuto — sem bloquear a escrita.
 */
function conteudoPareceTruncado(conteudo: string): boolean {
  const limpo = conteudo.trim();
  if (limpo.length === 0) return true;

  // HTML: o documento precisa estar fechado.
  if (/<html[\s>]/i.test(limpo) || /^<!doctype html/i.test(limpo)) {
    return !/<\/html>\s*$/i.test(limpo);
  }

  // JSON: precisa ser válido.
  const pareceJson =
    (limpo.startsWith("{") && limpo.endsWith("}")) ||
    (limpo.startsWith("[") && limpo.endsWith("]"));
  if (pareceJson) {
    try {
      JSON.parse(limpo);
      return false;
    } catch {
      return true;
    }
  }

  // Código com chaves: a contagem precisa fechar.
  const abre = (limpo.match(/{/g) ?? []).length;
  const fecha = (limpo.match(/}/g) ?? []).length;
  if (abre > 0 || fecha > 0) {
    return abre !== fecha;
  }

  return false;
}

export async function aplicarEscrita(
  caminho: string,
  conteudo: string,
  conteudoOriginal?: string
): Promise<void> {
  const uri = uriDoCaminho(caminho);
  if (!uri) {
    throw new Error(t("errorNoWorkspace"));
  }

  if (conteudoParecePlaceholder(conteudo)) {
    logAgente(
      `[ESCRITA] Bloqueada: placeholder em ${caminho} — "${conteudo.slice(0, 120)}"`
    );
    throw new Error(
      `Conteúdo inválido para "${caminho}": parece placeholder. Nenhuma alteração foi feita.`
    );
  }

  // Proteção: se o arquivo já existe e o novo conteúdo é muito menor,
  // provavelmente o modelo gerou só um trecho, não o arquivo completo.
  // Quando `conteudoOriginal` é informado (prévia ao vivo já gravou o arquivo),
  // a comparação usa o conteúdo original e não o estado atual do disco.
  let conteudoAnterior = conteudoOriginal;
  if (conteudoAnterior === undefined) {
    try {
      const dadosAntigos = await vscode.workspace.fs.readFile(uri);
      conteudoAnterior = Buffer.from(dadosAntigos).toString("utf8");
    } catch {
      conteudoAnterior = ""; // Arquivo não existe ainda — ok, será criado
    }
  }

  if (conteudoAnterior.length > 0) {
    const razao = conteudo.length / conteudoAnterior.length;
    // Arquivo muito menor pode ser uma redução legítima (ex.: index.html enxuto).
    // Só bloqueia quando, além de menor, o conteúdo parece truncado.
    if (razao < 0.20 && conteudoPareceTruncado(conteudo)) {
      logAgente(
        `[ESCRITA] Bloqueada: conteúdo para ${caminho} tem ${conteudo.length} chars (${(razao * 100).toFixed(0)}% do original de ${conteudoAnterior.length} chars)`
      );
      throw new Error(
        `Conteúdo para "${caminho}" parece incompleto (${conteudo.length} chars vs ${conteudoAnterior.length} do original). O modelo deve fornecer o ARQUIVO COMPLETO.`
      );
    }
  }

  const dados = Buffer.from(conteudo, "utf8");
  await vscode.workspace.fs.writeFile(uri, dados);
  const doc = await vscode.workspace.openTextDocument(uri);
  // Se o arquivo já está visível (a prévia ao vivo abriu a aba), não duplica.
  const jaVisivel = vscode.window.visibleTextEditors.some(
    (e) => e.document.uri.toString() === uri.toString()
  );
  if (!jaVisivel) {
    // Aba normal no grupo ativo — cada arquivo ganha sua própria aba,
    // sem dividir a tela em colunas (evita o visual de diff).
    await vscode.window.showTextDocument(doc, {
      preview: false,
      preserveFocus: true,
      viewColumn: vscode.ViewColumn.Active,
    });
  }
}

/** Restaura um arquivo ao conteúdo informado ("" remove o arquivo).
 *  Usado para desfazer uma gravação ao vivo que não passou na validação final. */
export async function restaurarArquivo(
  caminho: string,
  conteudo: string
): Promise<void> {
  const uri = uriDoCaminho(caminho);
  if (!uri) {
    return;
  }
  try {
    if (conteudo.length === 0) {
      await vscode.workspace.fs.delete(uri, { useTrash: false });
    } else {
      await vscode.workspace.fs.writeFile(uri, Buffer.from(conteudo, "utf8"));
    }
  } catch {
    // Arquivo pode não existir — ignora
  }
}

// ----------------------- Prévia ao vivo das edições -----------------------
// Enquanto o modelo transmite o conteúdo de um arquivo, cada bloco com caminho
// é gravado no arquivo real e a aba do editor é aberta, para o usuário ver a
// edição acontecendo em tempo real — fora do chat. Se a geração for
// interrompida ou falhar, o conteúdo original é restaurado.

interface ArquivoAoVivo {
  uri: vscode.Uri;
  original: string;
  existia: boolean;
  escrito: string;
  aberto: boolean;
}

/** Interpreta o cabeçalho de uma cerca de código e devolve o caminho do arquivo. */
function alvoDoCabecalhoBloco(cabecalho: string): string | undefined {
  if (/^forge:escrever\b/.test(cabecalho)) {
    return extrairAtributos(cabecalho).caminho;
  }
  if (cabecalho.startsWith("forge:")) {
    return undefined;
  }
  // ```cs:src/Arquivo.cs  (aceita também sufixos no estilo #L1-L20)
  const m = cabecalho.match(/^[\w+#.-]+:(\S+)$/);
  if (!m) {
    return undefined;
  }
  const caminho = m[1].replace(/#.*$/, "").replace(/^\.\//, "");
  return /\.\w+$/.test(caminho) ? caminho : undefined;
}

/** Extrai blocos de código que possuem caminho de arquivo — completos ou em andamento. */
function extrairBlocosComCaminho(
  texto: string
): { caminho: string; conteudo: string }[] {
  const blocos: { caminho: string; conteudo: string }[] = [];

  const regex = /```([^\n`]*)\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(texto)) !== null) {
    const caminho = alvoDoCabecalhoBloco(m[1].trim());
    if (caminho) {
      blocos.push({ caminho, conteudo: m[2].replace(/\n$/, "") });
    }
  }

  // Bloco ainda aberto (streaming): tudo o que está depois da última cerca.
  const cercas = texto.split("```").length - 1;
  if (cercas % 2 === 1) {
    const resto = texto.slice(texto.lastIndexOf("```") + 3);
    const nl = resto.indexOf("\n");
    if (nl >= 0) {
      const caminho = alvoDoCabecalhoBloco(resto.slice(0, nl).trim());
      if (caminho) {
        blocos.push({ caminho, conteudo: resto.slice(nl + 1) });
      }
    }
  }

  return blocos;
}

/** Grava o conteúdo dos arquivos em tempo real e abre a aba do editor. */
export class PreviaAoVivo {
  private texto = "";
  private arquivos = new Map<string, ArquivoAoVivo>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private fila: Promise<void> = Promise.resolve();

  constructor(private readonly habilitada: boolean) {}

  /** Recebe cada pedaço do streaming do modelo. */
  alimentar(pedaco: string): void {
    if (!this.habilitada || pedaco.length === 0) {
      return;
    }
    this.texto += pedaco;
    if (this.timer) {
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this.enfileirar();
    }, 250);
  }

  /** Reinicia o texto acumulado (nova rodada), preservando os originais conhecidos. */
  reiniciar(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    this.texto = "";
  }

  /** Aplica o restante que chegou e aguarda as gravações pendentes. */
  async concluir(): Promise<void> {
    if (!this.habilitada) {
      return;
    }
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    this.enfileirar();
    await this.fila;
  }

  /** Conteúdo original (antes da edição ao vivo) por caminho. */
  originais(): Map<string, string> {
    const mapa = new Map<string, string>();
    this.arquivos.forEach((arq, caminho) => mapa.set(caminho, arq.original));
    return mapa;
  }

  /** Desfaz todas as gravações ao vivo, voltando ao conteúdo original. */
  async restaurar(): Promise<void> {
    this.reiniciar();
    // Espera as gravações em andamento antes de restaurar, para não deixar
    // um conteúdo parcial sobrescrevendo o original.
    await this.fila;
    for (const arq of this.arquivos.values()) {
      try {
        if (!arq.existia) {
          await vscode.workspace.fs.delete(arq.uri, { useTrash: false });
        } else {
          await vscode.workspace.fs.writeFile(
            arq.uri,
            Buffer.from(arq.original, "utf8")
          );
        }
      } catch {
        // ignora falhas de restauração individuais
      }
    }
    this.arquivos.clear();
  }

  private enfileirar(): void {
    this.fila = this.fila.then(() => this.processar()).catch(() => undefined);
  }

  private async processar(): Promise<void> {
    for (const bloco of extrairBlocosComCaminho(this.texto)) {
      await this.aplicarBloco(bloco);
    }
  }

  private async aplicarBloco(bloco: {
    caminho: string;
    conteudo: string;
  }): Promise<void> {
    if (bloco.conteudo.length === 0) {
      return;
    }

    let arq = this.arquivos.get(bloco.caminho);
    if (!arq) {
      const uri = uriDoCaminho(bloco.caminho);
      if (!uri) {
        return;
      }
      let original = "";
      let existia = false;
      try {
        const dados = await vscode.workspace.fs.readFile(uri);
        original = Buffer.from(dados).toString("utf8");
        existia = true;
      } catch {
        // arquivo novo
      }
      arq = { uri, original, existia, escrito: original, aberto: false };
      this.arquivos.set(bloco.caminho, arq);
    }

    if (bloco.conteudo === arq.escrito) {
      return;
    }

    // Se o usuário começou a editar o arquivo, não sobrescreve o trabalho dele.
    if (arq.aberto) {
      const doc = vscode.workspace.textDocuments.find(
        (d) => d.uri.toString() === arq!.uri.toString()
      );
      if (doc?.isDirty) {
        return;
      }
    }

    arq.escrito = bloco.conteudo;
    await vscode.workspace.fs.writeFile(
      arq.uri,
      Buffer.from(bloco.conteudo, "utf8")
    );

    if (!arq.aberto) {
      arq.aberto = true;
      const visivel = vscode.window.visibleTextEditors.some(
        (e) => e.document.uri.toString() === arq!.uri.toString()
      );
      const doc = await vscode.workspace.openTextDocument(arq.uri);
      // Abre como aba no grupo ativo (sem dividir a tela em colunas).
      await vscode.window.showTextDocument(doc, {
        preview: false,
        preserveFocus: true,
        viewColumn: visivel ? undefined : vscode.ViewColumn.Active,
      });
    }
  }
}

/** Lê o conteúdo atual de um arquivo (ou "" se não existir). */
export async function lerConteudoAtual(caminho: string): Promise<string> {
  const uri = uriDoCaminho(caminho);
  if (!uri) {
    return "";
  }
  try {
    const dados = await vscode.workspace.fs.readFile(uri);
    return Buffer.from(dados).toString("utf8");
  } catch {
    return "";
  }
}

/**
 * Monta um bloco de contexto com o arquivo ativo e a seleção do editor.
 *
 * Só retorna algo quando existe uma SELEÇÃO real de texto — sinal explícito de
 * que o usuário quer falar sobre aquele trecho. Sem seleção, não inclui nem o
 * nome do arquivo: o editor ativo é facilmente "esquecido" em foco por uma
 * tarefa anterior (ex.: o arquivo que acabou de ser escrito automaticamente),
 * e reforçar isso a cada pergunta nova puxa o modelo de volta ao assunto
 * antigo mesmo quando o usuário mudou de tópico. Se o agente precisar do
 * arquivo ativo, ele pode descobrir isso com listar()/buscar()/ler().
 */
export function contextoEditor(): string {
  const ed = vscode.window.activeTextEditor;
  if (!ed) {
    return "";
  }
  const selecao = ed.document.getText(ed.selection);
  if (!selecao || selecao.trim().length === 0) {
    return "";
  }
  const caminho = caminhoRelativo(ed.document.uri);
  const linguagem = ed.document.languageId;
  const partes: string[] = [
    `Arquivo ativo no editor: ${caminho} (${linguagem}).`,
    t("unitTestSelectedSnippet"),
    "```",
    selecao.slice(0, 8000),
    "```",
  ];
  return partes.join("\n");
}

// ----------------------- Histórico de conversas -----------------------
// O histórico é gravado DENTRO do projeto, em ".microedcodeai/historico.json",
// ficando assim naturalmente separado por projeto.
// Formato: array de conversas, cada uma com id, título, data e mensagens.

const PASTA_HISTORICO = ".microedcodeai";
const ARQUIVO_HISTORICO = "historico.json";

export interface MensagemHistorico {
  horario: string;
  papel: "usuario" | "assistente";
  conteudo: string;
}

export interface ConversaHistorico {
  id: string;
  titulo: string;
  data: string;
  mensagens: MensagemHistorico[];
}

/** URI do arquivo de histórico dentro do projeto (ou undefined sem workspace). */
export function uriHistorico(): vscode.Uri | undefined {
  const pastas = vscode.workspace.workspaceFolders;
  if (!pastas || pastas.length === 0) {
    return undefined;
  }
  return vscode.Uri.joinPath(pastas[0].uri, PASTA_HISTORICO, ARQUIVO_HISTORICO);
}

/** Lê todas as conversas salvas no projeto. */
export async function lerHistoricoSalvo(): Promise<ConversaHistorico[]> {
  const uri = uriHistorico();
  if (!uri) return [];
  try {
    const dados = await vscode.workspace.fs.readFile(uri);
    const obj = JSON.parse(Buffer.from(dados).toString("utf8"));
    if (Array.isArray(obj)) {
      // Suporta formato antigo (EntradaHistorico[]) — converte para o novo
      if (obj.length > 0 && !("mensagens" in (obj[0] || {}))) {
        return converterFormatoAntigo(obj);
      }
      return obj as ConversaHistorico[];
    }
    return [];
  } catch {
    return [];
  }
}

/** Converte o formato antigo (array plano) para o novo formato (conversas agrupadas). */
function converterFormatoAntigo(entradas: any[]): ConversaHistorico[] {
  if (entradas.length === 0) return [];
  return [{
    id: gerarIdConversa(),
    titulo: entradas[0]?.conteudo?.substring(0, 60) || "Conversa antiga",
    data: entradas[0]?.horario || new Date().toISOString(),
    mensagens: entradas.map((e: any) => ({
      horario: e.horario,
      papel: e.papel,
      conteudo: e.conteudo,
    })),
  }];
}

function gerarIdConversa(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Salva o array completo de conversas em disco. */
async function salvarHistorico(conversas: ConversaHistorico[]): Promise<void> {
  const uri = uriHistorico();
  if (!uri) return;
  const pastas = vscode.workspace.workspaceFolders!;
  const pastaUri = vscode.Uri.joinPath(pastas[0].uri, PASTA_HISTORICO);
  await vscode.workspace.fs.createDirectory(pastaUri);
  const json = JSON.stringify(conversas, null, 2);
  await vscode.workspace.fs.writeFile(uri, Buffer.from(json, "utf8"));
}

/**
 * Anexa uma mensagem à conversa atual (cria uma nova se id não existir).
 * Retorna o id da conversa.
 */
export async function anexarMensagemHistorico(
  idConversa: string | undefined,
  papel: "usuario" | "assistente",
  conteudo: string
): Promise<string> {
  const texto = conteudo.trim();
  if (texto.length === 0) return idConversa || "";
  const conversas = await lerHistoricoSalvo();
  let conv: ConversaHistorico;

  if (idConversa) {
    conv = conversas.find(c => c.id === idConversa) || conversas[conversas.length - 1];
    if (!conv) {
      conv = { id: idConversa, titulo: texto.substring(0, 60), data: new Date().toISOString(), mensagens: [] };
      conversas.push(conv);
    }
  } else {
    // Nova conversa
    const novoId = gerarIdConversa();
    conv = { id: novoId, titulo: texto.substring(0, 60), data: new Date().toISOString(), mensagens: [] };
    conversas.push(conv);
  }

  conv.mensagens.push({ horario: new Date().toISOString(), papel, conteudo: texto });
  await salvarHistorico(conversas);
  return conv.id;
}

/** Retorna a conversa mais recente (undefined se não houver). */
export async function lerUltimaConversa(): Promise<ConversaHistorico | undefined> {
  const conversas = await lerHistoricoSalvo();
  return conversas[conversas.length - 1];
}

/** Retorna uma conversa específica pelo id. */
export async function carregarConversa(id: string): Promise<ConversaHistorico | undefined> {
  const conversas = await lerHistoricoSalvo();
  return conversas.find(c => c.id === id);
}

/** Apaga todas as conversas. */
export async function apagarHistorico(): Promise<void> {
  const uri = uriHistorico();
  if (uri) {
    await salvarHistorico([]);
  }
}