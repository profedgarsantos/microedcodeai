/**
 * Registro em memória das alterações feitas pelo agente durante a sessão.
 *
 * Cada gravação guarda o conteúdo anterior do arquivo, permitindo desfazer a
 * alteração depois — individualmente ou todas de uma vez. O registro vive só
 * enquanto a extensão estiver em execução (é "temporário", como um histórico
 * de undo local da IDE).
 */
import * as vscode from "vscode";

export interface AlteracaoRegistrada {
  id: string;
  caminho: string;
  /** Conteúdo do arquivo antes da alteração ("" quando o arquivo foi criado). */
  anterior: string;
  /** Conteúdo gravado pelo agente. */
  novo: string;
  revertida: boolean;
  em: number;
}

/** Item enviado ao webview — sem os conteúdos, que podem ser grandes. */
export interface AlteracaoResumo {
  id: string;
  caminho: string;
  criado: boolean;
  revertida: boolean;
  em: number;
}

/** Restaura o arquivo ao conteúdo informado ("" remove o arquivo). */
async function restaurar(caminho: string, conteudo: string): Promise<void> {
  const pasta = vscode.workspace.workspaceFolders?.[0];
  if (!pasta) {
    throw new Error("no workspace folder");
  }
  const uri = vscode.Uri.joinPath(pasta.uri, caminho);
  if (conteudo.length === 0) {
    try {
      await vscode.workspace.fs.delete(uri, { useTrash: false });
    } catch {
      // Arquivo já não existe — nada a fazer.
    }
    return;
  }
  await vscode.workspace.fs.writeFile(uri, Buffer.from(conteudo, "utf8"));
}

/** Histórico das alterações da sessão, com reversão individual ou total. */
export class RegistroAlteracoes {
  private itens: AlteracaoRegistrada[] = [];
  private contador = 0;

  /** Guarda uma alteração e devolve o id usado para revertê-la depois. */
  registrar(caminho: string, anterior: string, novo: string): string {
    const id = `a${++this.contador}`;
    this.itens.push({
      id,
      caminho,
      anterior,
      novo,
      revertida: false,
      em: Date.now(),
    });
    return id;
  }

  resumo(): AlteracaoResumo[] {
    return this.itens.map((item) => ({
      id: item.id,
      caminho: item.caminho,
      criado: item.anterior.length === 0,
      revertida: item.revertida,
      em: item.em,
    }));
  }

  /** Quantidade de alterações ainda não revertidas. */
  pendentes(): number {
    return this.itens.filter((item) => !item.revertida).length;
  }

  /**
   * Reverte uma alteração: o arquivo volta ao conteúdo anterior a ela.
   * Alterações posteriores do mesmo arquivo também são marcadas como
   * revertidas, pois o arquivo retorna a um estado anterior a elas.
   */
  async reverter(
    id: string
  ): Promise<{ ids: string[]; caminho: string } | undefined> {
    const indice = this.itens.findIndex((item) => item.id === id);
    if (indice < 0) {
      return undefined;
    }
    const alvo = this.itens[indice];
    if (alvo.revertida) {
      return { ids: [], caminho: alvo.caminho };
    }
    await restaurar(alvo.caminho, alvo.anterior);
    const ids: string[] = [];
    for (let i = indice; i < this.itens.length; i++) {
      const item = this.itens[i];
      if (item.caminho === alvo.caminho && !item.revertida) {
        item.revertida = true;
        ids.push(item.id);
      }
    }
    return { ids, caminho: alvo.caminho };
  }

  /** Reverte todas as alterações pendentes, agrupadas por arquivo. */
  async reverterTodas(): Promise<{ ids: string[]; caminhos: string[] }> {
    const ids: string[] = [];
    const caminhos: string[] = [];
    // Do mais antigo para o mais novo: a primeira alteração de cada arquivo
    // define o conteúdo a restaurar.
    const vistos = new Set<string>();
    for (const item of this.itens) {
      if (item.revertida) {
        continue;
      }
      if (!vistos.has(item.caminho)) {
        vistos.add(item.caminho);
        await restaurar(item.caminho, item.anterior);
        caminhos.push(item.caminho);
      }
      item.revertida = true;
      ids.push(item.id);
    }
    return { ids, caminhos };
  }
}
