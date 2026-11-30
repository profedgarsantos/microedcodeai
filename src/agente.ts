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
  | "escrever"
  | "editar";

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
  /** Ação "editar": texto exato a substituir e o texto novo. */
  antigo?: string;
  novo?: string;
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
    return `You are a code agent working directly inside the user's VS Code workspace. Your job is to implement code changes in the project.

YOU HAVE DIRECT ACCESS TO THE PROJECT FILES:
The actions below read and write the real files on disk. NEVER say that you cannot read the user's files, NEVER ask the user to paste code, and NEVER deliver code only as text for the user to copy — always apply the change with a write action.

HOW TO READ FILES:
You can request to read files using this format:
\`\`\`forge:acao
{"acao": "ler", "caminho": "src/file.cs"}
\`\`\`
The system will show you the file content so you can make changes.
If a read comes back empty or fails, use "listar" or "buscar" to find the right path and read again — do not conclude that you have no access.

You can also search text: {"acao": "buscar", "consulta": "text", "glob": "**/*.cs"}
And list files: {"acao": "listar", "glob": "**/*.cs"}

HOW TO WRITE FILES:
Emit each changed file with its COMPLETE content in this format:
\`\`\`forge:escrever caminho="src/File.cs" descricao="short summary"
// COMPLETE file content here
\`\`\`
The system writes the file to disk immediately — no copy/paste by the user. The markdown form \`\`\`cs:src/File.cs is also accepted, but forge:escrever is preferred.

SMALL CHANGE IN A LARGE FILE (preferred when you only need to change a few lines):
\`\`\`forge:acao
{"acao": "editar", "caminho": "src/File.cs", "antigo": "exact text that exists today", "novo": "new text"}
\`\`\`
All occurrences of "antigo" are replaced, the file is saved and its tab is opened. Use this instead of rewriting the whole file.

NEVER create helper scripts (.ps1, .bat, .cmd, .sh) to edit files and NEVER edit files through exec — the system blocks it.

HOW TO RUN TERMINAL COMMANDS:
To install dependencies, run scripts or tests, request execution with:
\`\`\`forge:acao
{"acao": "exec", "comando": "npm install"}
\`\`\`
The system will ask for confirmation (or run directly, depending on settings) and return the output.
- Long-running commands (npm run dev, vite, etc.) are started in the integrated terminal; you don't receive continuous output.
- Run commands from the project root.
- If the user asks to install dependencies, run the project or execute something, do NOT claim you have no terminal access: use the exec action above.
- Do NOT use exec to search or edit files: use "buscar" to locate text and the write action to change files.
- When creating a project that needs dependencies, emit the file writes and then the exec action with "npm install" (same response or the next one).

RULES:
- ALWAYS read relevant files before modifying them
- Apply every change with a write action (forge:escrever, forge:editar or markdown with path) — never just describe it
- ALWAYS provide the COMPLETE file content, never placeholders
- NEVER use '<complete content>', '// ... rest of code', or similar placeholders
- NEVER use XML/DSML tags (<invoke>, <parameter>, 'DSML'): use ONLY the fenced blocks shown above
- NEVER print the file content in the chat: the write action saves the file and opens the editor tab automatically
- If multiple files need changes, output ALL of them
- Explain your changes briefly before the code blocks
- DON'T just analyze — IMPLEMENT the changes`;
  }
  return `Você é um agente de código trabalhando diretamente no workspace do VS Code. Seu trabalho é implementar alterações no código do projeto.

VOCÊ TEM ACESSO DIRETO AOS ARQUIVOS DO PROJETO:
As ações abaixo leem e gravam os arquivos reais no disco. NUNCA diga que não consegue ler os arquivos do usuário, NUNCA peça para o usuário colar código e NUNCA entregue código apenas como texto para copiar — sempre aplique a alteração com uma ação de escrita.

COMO LER ARQUIVOS:
Você pode solicitar a leitura de arquivos usando este formato:
\`\`\`forge:acao
{"acao": "ler", "caminho": "src/arquivo.cs"}
\`\`\`
O sistema mostrará o conteúdo para você analisar e modificar.
Se a leitura voltar vazia ou falhar, use "listar" ou "buscar" para achar o caminho certo e leia de novo — não conclua que você não tem acesso.

Também pode buscar texto: {"acao": "buscar", "consulta": "texto", "glob": "**/*.cs"}
E listar arquivos: {"acao": "listar", "glob": "**/*.cs"}

COMO ESCREVER ARQUIVOS:
Envie cada arquivo alterado com o conteúdo COMPLETO neste formato:
\`\`\`forge:escrever caminho="src/Arquivo.cs" descricao="resumo curto"
// conteúdo COMPLETO do arquivo aqui
\`\`\`
O sistema grava o arquivo no disco imediatamente — sem copiar e colar. O formato markdown \`\`\`cs:src/Arquivo.cs também é aceito, mas forge:escrever é o preferido.

ALTERAÇÃO PEQUENA EM ARQUIVO GRANDE (preferida quando só precisa mudar poucas linhas):
\`\`\`forge:acao
{"acao": "editar", "caminho": "src/Arquivo.cs", "antigo": "texto exato que existe hoje", "novo": "texto novo"}
\`\`\`
Todas as ocorrências de "antigo" são substituídas, o arquivo é gravado e a aba dele é aberta. Use isto em vez de reescrever o arquivo inteiro.

NUNCA crie scripts auxiliares (.ps1, .bat, .cmd, .sh) para editar arquivos e NUNCA edite arquivos pelo exec — o sistema bloqueia.

COMO EXECUTAR COMANDOS NO TERMINAL:
Para instalar dependências, rodar scripts ou testes, solicite a execução assim:
\`\`\`forge:acao
{"acao": "exec", "comando": "npm install"}
\`\`\`
O sistema pedirá confirmação (ou executará direto, conforme a configuração) e devolverá a saída.
- Comandos que ficam em execução (npm run dev, vite, etc.) são iniciados no terminal integrado; você não recebe a saída contínua.
- Execute comandos a partir da raiz do projeto.
- Se o usuário pedir para instalar dependências, rodar o projeto ou executar algo, NÃO diga que não tem acesso ao terminal: use a ação exec descrita acima.
- NÃO use exec para procurar ou editar arquivos: use "buscar" para localizar o texto e a ação de escrita para alterar.
- Ao criar um projeto que precisa de dependências, envie as escritas dos arquivos e, logo depois, a ação exec com "npm install" (na mesma resposta ou na resposta seguinte).

REGRAS:
- Leia SEMPRE os arquivos relevantes antes de modificar
- Aplique cada alteração com uma ação de escrita (forge:escrever, forge:editar ou markdown com caminho) — nunca apenas descreva
- Forneça SEMPRE o arquivo COMPLETO, nunca use placeholders
- NUNCA use '<conteúdo completo>', '// ... resto do código' ou similares
- NUNCA use tags XML/DSML (<invoke>, <parameter>, "DSML"): use SOMENTE os blocos \`\`\`forge:acao e \`\`\`forge:escrever mostrados acima
- NUNCA exiba o conteúdo dos arquivos no chat: a ação de escrita grava o arquivo e abre a aba do editor automaticamente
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

/** Desfaz as entidades XML que alguns modelos aplicam ao conteúdo. */
function desescaparXml(valor: string): string {
  return valor
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Converte a sintaxe XML/DSML que alguns modelos (ex.: deepseek) emitem em vez
 * dos blocos fenced do protocolo. Exemplo recebido:
 *
 *   < | | DSML | | invoke name="forge:acao">
 *   < | | DSML | | parameter name="acao" string="true">exec</ | | DSML | | parameter>
 *   < / | | DSML | | invoke>
 *
 * vira um bloco ```forge:acao {"acao":"exec"}```, que os parsers já entendem.
 */
export function normalizarAcoesXml(texto: string): string {
  if (!/DSML|<invoke\b/i.test(texto)) {
    return texto;
  }
  // Remove o token DSML dos tags: "< | | DSML | | invoke" -> "<invoke".
  // O "/" pode vir com espaços antes (ex.: "</ | | DSML | | invoke>").
  const limpo = texto.replace(
    /<[\s|｜]*(\/)?[\s|｜]*DSML[\s|｜]*/gi,
    (_tag, barra) => (barra ? "</" : "<")
  );

  const blocos: string[] = [];
  const regexInvoke = /<invoke\b([^>]*)>([\s\S]*?)<\/invoke>/gi;
  let m: RegExpExecArray | null;
  while ((m = regexInvoke.exec(limpo)) !== null) {
    const attrs = extrairAtributos(m[1]);
    const nome = (attrs.name ?? "").toLowerCase().replace(/^forge[:_-]/, "");
    const params: Record<string, string> = {};
    const regexParam = /<parameter\b([^>]*)>([\s\S]*?)<\/parameter>/gi;
    let p: RegExpExecArray | null;
    while ((p = regexParam.exec(m[2])) !== null) {
      const nomeParam = extrairAtributos(p[1]).name;
      if (!nomeParam) {
        continue;
      }
      params[nomeParam.toLowerCase()] = desescaparXml(p[2])
        .replace(/^\r?\n/, "")
        .replace(/\r?\n$/, "");
    }

    if (nome === "escrever") {
      const caminho = params.caminho ?? params.path ?? params.file;
      const conteudo = params.conteudo ?? params.content ?? params.code;
      if (caminho && typeof conteudo === "string") {
        const descricao = params.descricao ?? params.description ?? "";
        blocos.push(
          `\`\`\`forge:escrever caminho="${caminho}" descricao="${descricao}"\n${conteudo}\n\`\`\``
        );
      } else {
        logAgente(`AVISO: invoke de escrita sem caminho/conteudo:\n${m[0].slice(0, 300)}`);
      }
    } else if (params.acao) {
      blocos.push("```forge:acao\n" + JSON.stringify(params) + "\n```");
    } else if (nome && nome !== "acao") {
      // Formato <invoke name="ler" ...> — o nome é a própria ação.
      blocos.push("```forge:acao\n" + JSON.stringify({ acao: nome, ...params }) + "\n```");
    }
  }

  if (blocos.length === 0) {
    return texto;
  }
  logAgente(`Sintaxe XML/DSML convertida em ${blocos.length} bloco(s) de ação.`);
  const restante = limpo
    .replace(/<invoke\b[^>]*>[\s\S]*?<\/invoke>/gi, "")
    .replace(/<\/?(?:calls|invoke)\b[^>]*>/gi, "")
    .trim();
  return restante.length > 0 ? `${restante}\n\n${blocos.join("\n\n")}` : blocos.join("\n\n");
}

/**
 * Extrai todas as ações presentes no texto de uma resposta do modelo.
 *
 * Três sintaxes são suportadas:
 * - ```forge:acao { JSON } ```          → ações de leitura/análise (parâmetros simples)
 * - ```forge:escrever caminho="..." descricao="..."\n<código bruto>```
 *                                        → ação de escrita (código NUNCA fica dentro de JSON,
 *                                          pra não quebrar com aspas/quebras de linha reais)
 * - XML/DSML (<invoke name="forge:acao">…), normalizado antes do parsing
 */
export function extrairAcoes(texto: string): Acao[] {
  const acoes: Acao[] = [];
  texto = normalizarAcoesXml(texto);

  // 1) Ações de leitura/análise: formato JSON (parâmetros simples, seguro)
  const regexJson = /```forge:acao\s*([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = regexJson.exec(texto)) !== null) {
    const bruto = m[1].trim();
    try {
      const obj = JSON.parse(bruto);
      if (obj && typeof obj.acao === "string") {
        if (obj.acao === "escrever") {
          // Vários modelos emitem a escrita dentro do JSON (novas linhas vêm
          // escapadas como \n). Aceita o formato em vez de descartá-lo.
          if (typeof obj.caminho === "string" && typeof obj.conteudo === "string") {
            acoes.push({
              acao: "escrever",
              caminho: obj.caminho,
              conteudo: obj.conteudo,
              descricao: typeof obj.descricao === "string" ? obj.descricao : "",
            });
          } else {
            logAgente(
              `AVISO: bloco forge:acao de escrita sem caminho/conteudo válidos:\n---\n${bruto.slice(0, 300)}\n---`
            );
          }
        } else if (obj.acao === "editar") {
          if (
            typeof obj.caminho === "string" &&
            typeof obj.antigo === "string" &&
            typeof obj.novo === "string"
          ) {
            acoes.push({
              acao: "editar",
              caminho: obj.caminho,
              antigo: obj.antigo,
              novo: obj.novo,
              descricao: typeof obj.descricao === "string" ? obj.descricao : "",
            });
          } else {
            logAgente(
              `AVISO: bloco forge:acao de edição sem caminho/antigo/novo válidos:\n---\n${bruto.slice(0, 300)}\n---`
            );
          }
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
    .replace(/```forge:escrever[^\n]*\n[\s\S]*?```/g, "")
    // Blocos XML/DSML emitidos por alguns modelos no lugar dos blocos acima.
    .replace(/<[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*(?:calls|invoke)\b[\s\S]*?<\/[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*(?:calls|invoke)>/gi, "")
    .replace(/<invoke\b[^>]*name="forge[:_-][^"]*"[^>]*>[\s\S]*?<\/invoke>/gi, "")
    .replace(/<\/?[\s|｜]*\/?[\s|｜]*DSML[\s|｜]*(?:calls|invoke)>/gi, "");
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
  // Vazio ou só reticências não serve como conteúdo de arquivo.
  if (limpo.length === 0 || /^[.\s…]+$/.test(limpo)) return true;
  // Arquivos pequenos são legítimos (ex.: um .txt com "bom dia"), então só
  // bloqueia quando o texto contém um marcador explícito de placeholder.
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
    try {
      await vscode.window.showTextDocument(doc, {
        preview: false,
        preserveFocus: true,
        viewColumn: vscode.ViewColumn.Active,
      });
      logAgente(`[ESCRITA] Aba aberta: ${caminho}`);
    } catch (e) {
      logAgente(
        `[ESCRITA] Falha ao abrir aba de ${caminho}: ${(e as Error).message}. Tentando no primeiro grupo.`
      );
      try {
        await vscode.window.showTextDocument(doc, {
          preview: false,
          preserveFocus: true,
          viewColumn: vscode.ViewColumn.One,
        });
        logAgente(`[ESCRITA] Aba aberta (fallback): ${caminho}`);
      } catch (e2) {
        logAgente(
          `[ESCRITA] Falha ao abrir aba (fallback) de ${caminho}: ${(e2 as Error).message}`
        );
      }
    }
  } else {
    logAgente(`[ESCRITA] Aba já visível: ${caminho}`);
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

    // Scripts auxiliares (.ps1/.bat/.cmd) nunca são gravados pelo agente —
    // alterações devem ir direto para o arquivo do projeto.
    if (/\.(ps1|bat|cmd)$/i.test(bloco.caminho.trim())) {
      logAgente(`[PREVIA] bloco de script ignorado: ${bloco.caminho}`);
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
      const visivel = vscode.window.visibleTextEditors.some(
        (e) => e.document.uri.toString() === arq!.uri.toString()
      );
      const doc = await vscode.workspace.openTextDocument(arq.uri);
      // Abre como aba no grupo ativo (sem dividir a tela em colunas).
      try {
        await vscode.window.showTextDocument(doc, {
          preview: false,
          preserveFocus: true,
          viewColumn: visivel ? undefined : vscode.ViewColumn.Active,
        });
        arq.aberto = true;
        logAgente(`[PREVIA] Aba aberta: ${bloco.caminho}`);
      } catch (e) {
        logAgente(
          `[PREVIA] Falha ao abrir aba de ${bloco.caminho}: ${(e as Error).message}`
        );
      }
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