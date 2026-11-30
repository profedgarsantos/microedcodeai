// Regras permanentes do usuário, injetadas no prompt de sistema do agente.
//
// Duas camadas:
// - Globais (do sistema): setting "microedcodeai.regrasGlobais", valem para
//   todos os projetos desta máquina.
// - Do projeto: arquivo ".microedcodeai/regras.md" dentro da pasta aberta,
//   versionável junto com o código e específico de cada projeto.

import * as vscode from "vscode";
import { idiomaAtivo } from "./i18n";

const PASTA_PROJETO = ".microedcodeai";
const ARQUIVO_PROJETO = "regras.md";

/** Regras globais (setting da aplicação). */
export function lerRegrasGlobais(): string {
  const cfg = vscode.workspace.getConfiguration("microedcodeai");
  return (cfg.get<string>("regrasGlobais", "") || "").trim();
}

export async function salvarRegrasGlobais(texto: string): Promise<void> {
  const cfg = vscode.workspace.getConfiguration("microedcodeai");
  await cfg.update(
    "regrasGlobais",
    texto.trim(),
    vscode.ConfigurationTarget.Global
  );
}

function pastaRegrasProjeto(): vscode.Uri | undefined {
  const pastas = vscode.workspace.workspaceFolders;
  if (!pastas || pastas.length === 0) {
    return undefined;
  }
  return vscode.Uri.joinPath(pastas[0].uri, PASTA_PROJETO);
}

/** Regras do projeto aberto (".microedcodeai/regras.md"). */
export async function lerRegrasProjeto(): Promise<string> {
  const pasta = pastaRegrasProjeto();
  if (!pasta) {
    return "";
  }
  try {
    const dados = await vscode.workspace.fs.readFile(
      vscode.Uri.joinPath(pasta, ARQUIVO_PROJETO)
    );
    return Buffer.from(dados).toString("utf8").trim();
  } catch {
    return "";
  }
}

/** Grava as regras do projeto. Texto vazio remove o arquivo. */
export async function salvarRegrasProjeto(texto: string): Promise<void> {
  const pasta = pastaRegrasProjeto();
  if (!pasta) {
    return;
  }
  const arquivo = vscode.Uri.joinPath(pasta, ARQUIVO_PROJETO);
  const limpo = texto.trim();
  if ((await lerRegrasProjeto()) === limpo) {
    return;
  }
  if (limpo.length === 0) {
    try {
      await vscode.workspace.fs.delete(arquivo, { useTrash: false });
    } catch {
      // arquivo já não existia
    }
    return;
  }
  await vscode.workspace.fs.createDirectory(pasta);
  await vscode.workspace.fs.writeFile(arquivo, Buffer.from(limpo + "\n", "utf8"));
}

/**
 * Monta o bloco de regras para anexar ao prompt de sistema.
 * Retorna "" quando não há nenhuma regra definida.
 */
export async function montarRegrasParaPrompt(): Promise<string> {
  const globais = lerRegrasGlobais();
  const projeto = await lerRegrasProjeto();
  if (!globais && !projeto) {
    return "";
  }
  const pt = idiomaAtivo() === "pt";
  const blocos: string[] = [];
  if (globais) {
    blocos.push(
      pt
        ? `REGRAS GLOBAIS (valem para todos os projetos):\n${globais}`
        : `GLOBAL RULES (apply to every project):\n${globais}`
    );
  }
  if (projeto) {
    blocos.push(
      pt
        ? `REGRAS DESTE PROJETO (valem apenas aqui):\n${projeto}`
        : `RULES FOR THIS PROJECT (apply here only):\n${projeto}`
    );
  }
  blocos.push(
    pt
      ? "Siga estas regras em todas as respostas e alterações de código. Elas têm prioridade sobre as preferências padrão."
      : "Follow these rules in every answer and code change. They take precedence over default preferences."
  );
  return blocos.join("\n\n");
}
