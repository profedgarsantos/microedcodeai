import * as vscode from "vscode";
import { ProviderType } from "./providers";

/**
 * Modelos salvos: guarda cada combinação provedor + modelo + URL base que o
 * usuário configurou, para poder alternar entre elas depois sem redigitar a
 * configuração. A chave de API continua sendo guardada por provedor
 * (secrets), então trocar de modelo salvo nunca pede a chave de novo.
 */

export interface PerfilIa {
  /** Identificador estável usado pela interface. */
  id: string;
  providerType: ProviderType;
  model: string;
  baseUrl: string;
  /** Momento do último uso (para ordenar os mais recentes primeiro). */
  atualizadoEm: number;
}

/** Quantidade máxima de perfis guardados. */
const LIMITE_PERFIS = 30;

const CHAVE_ESTADO = "microedcodeai.perfis";

/** Identidade de um perfil: provedor + modelo + URL base (sem duplicatas). */
export function identidadePerfil(perfil: {
  providerType: ProviderType;
  model: string;
  baseUrl: string;
}): string {
  return `${perfil.providerType}|${perfil.model.trim()}|${perfil.baseUrl.trim()}`;
}

/** Lê a lista de modelos salvos, descartando entradas inválidas. */
export function lerPerfis(contexto: vscode.ExtensionContext): PerfilIa[] {
  const lista = contexto.globalState.get<PerfilIa[]>(CHAVE_ESTADO, []);
  if (!Array.isArray(lista)) {
    return [];
  }
  return lista.filter(
    (item) =>
      !!item &&
      typeof item.id === "string" &&
      typeof item.model === "string" &&
      item.model.trim().length > 0
  );
}

/** Grava a lista de modelos salvos. */
export async function gravarPerfis(
  contexto: vscode.ExtensionContext,
  perfis: PerfilIa[]
): Promise<void> {
  await contexto.globalState.update(CHAVE_ESTADO, perfis);
}

/**
 * Registra (ou atualiza) a configuração atual na lista de modelos salvos e
 * devolve a lista resultante, ordenada do uso mais recente para o mais antigo.
 */
export async function registrarPerfil(
  contexto: vscode.ExtensionContext,
  dados: { providerType: ProviderType; model: string; baseUrl: string }
): Promise<PerfilIa[]> {
  const model = (dados.model ?? "").trim();
  if (!model) {
    return lerPerfis(contexto);
  }
  const baseUrl = (dados.baseUrl ?? "").trim();
  const chave = identidadePerfil({ providerType: dados.providerType, model, baseUrl });
  const perfis = lerPerfis(contexto);
  const existente = perfis.find((item) => identidadePerfil(item) === chave);

  if (existente) {
    existente.atualizadoEm = Date.now();
  } else {
    perfis.push({
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      providerType: dados.providerType,
      model,
      baseUrl,
      atualizadoEm: Date.now(),
    });
  }

  perfis.sort((a, b) => b.atualizadoEm - a.atualizadoEm);
  const resultado = perfis.slice(0, LIMITE_PERFIS);
  await gravarPerfis(contexto, resultado);
  return resultado;
}

/** Remove um modelo salvo pelo identificador. */
export async function excluirPerfil(
  contexto: vscode.ExtensionContext,
  id: string
): Promise<PerfilIa[]> {
  const restantes = lerPerfis(contexto).filter((item) => item.id !== id);
  await gravarPerfis(contexto, restantes);
  return restantes;
}
