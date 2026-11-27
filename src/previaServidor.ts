/**
 * Pré-visualização no navegador embutido (Simple Browser).
 *
 * Webviews do VS Code não carregam URLs `file://` dentro do iframe, então
 * HTML com CSS/JS/imagens relativas precisa ser servido por HTTP. Aqui sobe
 * um servidor estático mínimo (sem dependências) com raiz na pasta do projeto
 * e a página é aberta no Simple Browser — o mesmo recurso usado pelo Trae.
 */
import * as vscode from "vscode";
import * as http from "http";
import * as fs from "fs";
import * as path from "path";

const TIPOS_MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".cjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".wasm": "application/wasm",
};

let servidor: http.Server | undefined;
let porta = 0;
let iniciando: Promise<number> | undefined;

function raizProjeto(): string | undefined {
  const pasta = vscode.workspace.workspaceFolders?.[0];
  return pasta && pasta.uri.scheme === "file" ? pasta.uri.fsPath : undefined;
}

function responder404(res: http.ServerResponse): void {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 — arquivo não encontrado na pasta do projeto.");
}

function servirArquivo(caminho: string, res: http.ServerResponse): void {
  const tipo = TIPOS_MIME[path.extname(caminho).toLowerCase()] ?? "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": tipo,
    // Sem cache: o arquivo pode ter mudado durante a edição.
    "Cache-Control": "no-store",
  });
  const fluxo = fs.createReadStream(caminho);
  fluxo.on("error", () => responder404(res));
  fluxo.pipe(res);
}

/** Garante o servidor estático e retorna a porta em que está ouvindo. */
export async function iniciarServidorPrevia(): Promise<number> {
  if (porta > 0) {
    return porta;
  }
  if (iniciando) {
    return iniciando;
  }

  iniciando = new Promise<number>((resolve, reject) => {
    const raiz = raizProjeto();
    if (!raiz) {
      reject(new Error("Nenhuma pasta de projeto aberta."));
      return;
    }

    const srv = http.createServer((req, res) => {
      const raizAtual = raizProjeto();
      if (!raizAtual) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Nenhuma pasta de projeto aberta.");
        return;
      }

      let caminhoUrl = "/";
      try {
        caminhoUrl = decodeURIComponent((req.url ?? "/").split("?")[0].split("#")[0]);
      } catch {
        caminhoUrl = "/";
      }

      const relativo = caminhoUrl.replace(/^\/+/, "");
      const alvo = path.resolve(raizAtual, relativo);
      const raizResolvida = path.resolve(raizAtual);
      // Impede acesso a arquivos fora da pasta do projeto.
      if (alvo !== raizResolvida && !alvo.startsWith(raizResolvida + path.sep)) {
        res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("403 — acesso negado.");
        return;
      }

      fs.stat(alvo, (erro, info) => {
        if (erro) {
          responder404(res);
          return;
        }
        if (info.isDirectory()) {
          const indice = path.join(alvo, "index.html");
          const indiceHtm = path.join(alvo, "index.htm");
          const usar = fs.existsSync(indice) ? indice : fs.existsSync(indiceHtm) ? indiceHtm : undefined;
          if (usar) {
            servirArquivo(usar, res);
          } else {
            responder404(res);
          }
          return;
        }
        servirArquivo(alvo, res);
      });
    });

    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const endereco = srv.address();
      porta = typeof endereco === "object" && endereco ? endereco.port : 0;
      servidor = srv;
      resolve(porta);
    });
  }).finally(() => {
    iniciando = undefined;
  });

  return iniciando;
}

/** Abre uma URL no navegador embutido (Simple Browser). */
export async function abrirUrlNoNavegador(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error("URL inválida para pré-visualização.");
  }
  try {
    // Comando interno do Simple Browser: abre ao lado sem roubar o foco.
    // Também ativa a extensão embutida (onCommand) na primeira chamada.
    await vscode.commands.executeCommand(
      "simpleBrowser.api.open",
      vscode.Uri.parse(url),
      { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }
    );
    return;
  } catch {
    // Cai no comando público abaixo.
  }
  await vscode.commands.executeCommand("simpleBrowser.show", url);
}

/** Serve um arquivo do projeto e o abre no navegador embutido. */
export async function abrirPreviaDeArquivo(caminhoRelativo: string): Promise<void> {
  const portaAtual = await iniciarServidorPrevia();
  const partes = caminhoRelativo
    .replace(/\\/g, "/")
    .split("/")
    .filter((p) => p.length > 0)
    .map(encodeURIComponent);
  await abrirUrlNoNavegador(`http://127.0.0.1:${portaAtual}/${partes.join("/")}`);
}

/** Encerra o servidor estático (chamado ao desativar a extensão). */
export function pararServidorPrevia(): void {
  if (servidor) {
    try {
      servidor.close();
    } catch {
      /* já encerrado */
    }
  }
  servidor = undefined;
  porta = 0;
}

/** Porta padrão do servidor de desenvolvimento de cada framework. */
const PORTA_FRAMEWORK: Record<string, number> = {
  next: 3000,
  nuxt: 3000,
  "@angular/cli": 4200,
  "react-scripts": 3000,
  "@sveltejs/kit": 5173,
  astro: 4321,
  vite: 5173,
  "@vue/cli-service": 8080,
  parcel: 1234,
};

function lerJson(arquivo: string): any | undefined {
  try {
    const texto = fs.readFileSync(arquivo, "utf8").replace(/^\uFEFF/, "");
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}

/** Extrai uma porta explícita do script (`--port 4000`, `-p 4000`, `PORT=4000`). */
function portaDoScript(script: string): number | undefined {
  const achado = script.match(/(?:--port[=\s]+|-p\s+|PORT=)(\d{2,5})/);
  return achado ? Number(achado[1]) : undefined;
}

/** Detecta a URL do dev server em uma pasta com package.json. */
function detectarEmPasta(pasta: string): string | undefined {
  const pacote = lerJson(path.join(pasta, "package.json"));
  if (!pacote) {
    return undefined;
  }
  const dependencias = {
    ...(pacote.dependencies ?? {}),
    ...(pacote.devDependencies ?? {}),
  };
  const scripts = pacote.scripts ?? {};
  const script = [scripts.dev, scripts.start, scripts.preview].find(
    (valor: unknown) => typeof valor === "string" && valor.trim().length > 0
  ) as string | undefined;
  if (!script) {
    return undefined;
  }
  const framework = Object.keys(PORTA_FRAMEWORK).find((nome) => dependencias[nome]);
  if (!framework) {
    return undefined;
  }
  const porta = portaDoScript(script) ?? PORTA_FRAMEWORK[framework];
  return `http://localhost:${porta}`;
}

/**
 * Descobre a URL de pré-visualização de um projeto com servidor próprio
 * (Vite/React, Next, Angular, Vue, Astro, Svelte...). Considera a raiz do
 * workspace e pastas onde a tarefa criou um package.json.
 */
export function detectarPreviaDoProjeto(
  arquivosTarefa?: Iterable<string>
): string | undefined {
  const raiz = raizProjeto();
  if (!raiz) {
    return undefined;
  }

  const raizResolvida = path.resolve(raiz) + path.sep;
  const pastas: string[] = [];
  const adicionar = (pasta: string): void => {
    const alvo = path.resolve(pasta);
    if (alvo !== path.resolve(raiz) && !alvo.startsWith(raizResolvida)) {
      return;
    }
    if (!pastas.includes(alvo)) {
      pastas.push(alvo);
    }
  };

  adicionar(path.resolve(raiz));
  for (const relativo of arquivosTarefa ?? []) {
    const absoluto = path.resolve(raiz, relativo);
    if (path.basename(absoluto).toLowerCase() === "package.json") {
      adicionar(path.dirname(absoluto));
    }
  }

  for (const pasta of pastas) {
    const url = detectarEmPasta(pasta);
    if (url) {
      return url;
    }
  }
  return undefined;
}
