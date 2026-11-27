import { spawn, ChildProcessWithoutNullStreams } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { ProviderType } from "./providers";

/**
 * Ditado por voz: captura de áudio com a API nativa do Windows (winmm/waveIn,
 * via PowerShell) e transcrição por IA.
 *
 * Por que não usar o microfone direto no webview: o VS Code bloqueia
 * getUserMedia dentro de webviews (política de permissões). Por que não exigir
 * ffmpeg: nem todos os usuários o têm instalado. A API waveIn do Windows já
 * grava WAV mono 16 kHz sem nenhuma dependência externa, e permite escolher o
 * dispositivo. A captura é Windows-only; em outros sistemas o recurso é
 * desabilitado com aviso.
 *
 * A transcrição usa /audio/transcriptions dos provedores que a oferecem
 * (OpenAI e endpoints compatíveis, como Groq).
 */

/** Provedores capazes de transcrever áudio em texto. */
const PROVEDORES_COM_TRANSCRICAO: ProviderType[] = [
  "openai",
  "openai-compativel",
  "groq",
  "mistral",
];

/** Duração máxima de uma gravação (segundos), para não deixar a captura solta. */
const DURACAO_MAXIMA_GRAVACAO = 120;

/** Tempo máximo para o PowerShell iniciar a captura (a primeira execução compila o C#). */
const TEMPO_LIMITE_INICIO_MS = 25_000;

export interface DispositivoAudio {
  indice: number;
  nome: string;
}

export interface Gravacao {
  processo: ChildProcessWithoutNullStreams;
  arquivo: string;
  sinalParada: string;
}

/** Indica se o sistema atual permite a captura de áudio nativa. */
export function capturaDisponivel(): boolean {
  return process.platform === "win32";
}

/** Indica se o provedor atual oferece transcrição de áudio. */
export function providerSuportaTranscricao(tipo: ProviderType): boolean {
  return PROVEDORES_COM_TRANSCRICAO.includes(tipo);
}

/**
 * Script PowerShell que grava e lista microfones usando waveIn (winmm).
 * O C# é compilado em memória pelo Add-Type: sem dependências externas.
 */
const SCRIPT_CAPTURA = `
param(
  [string] $Modo = "listar",
  [int] $Indice = -1,
  [string] $Saida = "",
  [string] $Sinal = "",
  [int] $MaxSegundos = 120
)

$ErrorActionPreference = "Stop"

$codigo = @'
using System;
using System.IO;
using System.Text;
using System.Runtime.InteropServices;
using System.Threading;

public static class MicroCaptura {
  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public struct WAVEFORMATEX {
    public ushort wFormatTag;
    public ushort nChannels;
    public uint nSamplesPerSec;
    public uint nAvgBytesPerSec;
    public ushort nBlockAlign;
    public ushort wBitsPerSample;
    public ushort cbSize;
  }

  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public struct WAVEINCAPS {
    public ushort wMid;
    public ushort wPid;
    public uint vDriverVersion;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst=32)]
    public string szPname;
    public uint dwFormats;
    public ushort wChannels;
    public ushort wReserved1;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct WAVEHDR {
    public IntPtr lpData;
    public uint dwBufferLength;
    public uint dwBytesRecorded;
    public IntPtr dwUser;
    public uint dwFlags;
    public uint dwLoops;
    public IntPtr lpNext;
    public IntPtr reserved;
  }

  [DllImport("winmm.dll")] static extern int waveInGetNumDevs();
  [DllImport("winmm.dll", CharSet=CharSet.Unicode)] static extern int waveInGetDevCapsW(int id, ref WAVEINCAPS caps, int tamanho);
  [DllImport("winmm.dll")] static extern int waveInOpen(out IntPtr h, int id, ref WAVEFORMATEX fmt, IntPtr callback, IntPtr instancia, int flags);
  [DllImport("winmm.dll")] static extern int waveInPrepareHeader(IntPtr h, ref WAVEHDR hdr, int tamanho);
  [DllImport("winmm.dll")] static extern int waveInUnprepareHeader(IntPtr h, ref WAVEHDR hdr, int tamanho);
  [DllImport("winmm.dll")] static extern int waveInAddBuffer(IntPtr h, ref WAVEHDR hdr, int tamanho);
  [DllImport("winmm.dll")] static extern int waveInStart(IntPtr h);
  [DllImport("winmm.dll")] static extern int waveInStop(IntPtr h);
  [DllImport("winmm.dll")] static extern int waveInReset(IntPtr h);
  [DllImport("winmm.dll")] static extern int waveInClose(IntPtr h);

  public static int Quantidade() {
    return waveInGetNumDevs();
  }

  public static string Nome(int id) {
    WAVEINCAPS caps = new WAVEINCAPS();
    if (waveInGetDevCapsW(id, ref caps, Marshal.SizeOf(typeof(WAVEINCAPS))) != 0) {
      return "";
    }
    return (caps.szPname == null ? "" : caps.szPname.Trim());
  }

  public static int Gravar(int id, string saida, string sinalParar, int maxSegundos) {
    WAVEFORMATEX fmt = new WAVEFORMATEX();
    fmt.wFormatTag = 1;
    fmt.nChannels = 1;
    fmt.nSamplesPerSec = 16000;
    fmt.wBitsPerSample = 16;
    fmt.nBlockAlign = 2;
    fmt.nAvgBytesPerSec = 32000;
    fmt.cbSize = 0;

    IntPtr h;
    int erro = waveInOpen(out h, id, ref fmt, IntPtr.Zero, IntPtr.Zero, 0);
    if (erro != 0) {
      throw new Exception("Nao foi possivel abrir o microfone (codigo " + erro + ").");
    }

    int tamPoco = 3200; // 0,1 s de audio mono 16 kHz 16-bit
    int qtde = 8;
    int tamHdr = Marshal.SizeOf(typeof(WAVEHDR));
    IntPtr[] memoria = new IntPtr[qtde];
    WAVEHDR[] hdrs = new WAVEHDR[qtde];

    for (int i = 0; i < qtde; i++) {
      memoria[i] = Marshal.AllocHGlobal(tamPoco);
      hdrs[i].lpData = memoria[i];
      hdrs[i].dwBufferLength = (uint)tamPoco;
      waveInPrepareHeader(h, ref hdrs[i], tamHdr);
      waveInAddBuffer(h, ref hdrs[i], tamHdr);
    }

    MemoryStream acumulado = new MemoryStream();
    waveInStart(h);
    Console.Out.WriteLine("PRONTO");
    Console.Out.Flush();

    DateTime inicio = DateTime.UtcNow;
    bool ativo = true;
    while (ativo) {
      Thread.Sleep(40);
      for (int i = 0; i < qtde; i++) {
        if ((hdrs[i].dwFlags & 1u) != 0u) {
          int n = (int)hdrs[i].dwBytesRecorded;
          if (n > 0) {
            byte[] bloco = new byte[n];
            Marshal.Copy(hdrs[i].lpData, bloco, 0, n);
            acumulado.Write(bloco, 0, n);
          }
          waveInUnprepareHeader(h, ref hdrs[i], tamHdr);
          hdrs[i].dwFlags = 0;
          hdrs[i].dwBytesRecorded = 0;
          hdrs[i].dwBufferLength = (uint)tamPoco;
          hdrs[i].lpData = memoria[i];
          waveInPrepareHeader(h, ref hdrs[i], tamHdr);
          waveInAddBuffer(h, ref hdrs[i], tamHdr);
        }
      }
      if (sinalParar != "" && File.Exists(sinalParar)) {
        ativo = false;
      }
      if ((DateTime.UtcNow - inicio).TotalSeconds >= maxSegundos) {
        ativo = false;
      }
    }

    waveInStop(h);
    waveInReset(h);
    Thread.Sleep(120);

    for (int i = 0; i < qtde; i++) {
      int n = (int)hdrs[i].dwBytesRecorded;
      if ((hdrs[i].dwFlags & 1u) != 0u && n > 0) {
        byte[] bloco = new byte[n];
        Marshal.Copy(hdrs[i].lpData, bloco, 0, n);
        acumulado.Write(bloco, 0, n);
      }
      waveInUnprepareHeader(h, ref hdrs[i], tamHdr);
      Marshal.FreeHGlobal(memoria[i]);
    }
    waveInClose(h);

    byte[] dados = acumulado.ToArray();
    using (FileStream fs = new FileStream(saida, FileMode.Create, FileAccess.Write))
    using (BinaryWriter w = new BinaryWriter(fs)) {
      w.Write(Encoding.ASCII.GetBytes("RIFF"));
      w.Write((uint)(36 + dados.Length));
      w.Write(Encoding.ASCII.GetBytes("WAVEfmt "));
      w.Write((uint)16);
      w.Write((ushort)1);
      w.Write((ushort)1);
      w.Write((uint)16000);
      w.Write((uint)32000);
      w.Write((ushort)2);
      w.Write((ushort)16);
      w.Write(Encoding.ASCII.GetBytes("data"));
      w.Write((uint)dados.Length);
      w.Write(dados);
    }
    return dados.Length;
  }
}
'@

try {
  [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
  Add-Type -TypeDefinition $codigo -Language CSharp

  if ($Modo -eq "listar") {
    $total = [MicroCaptura]::Quantidade()
    for ($i = 0; $i -lt $total; $i++) {
      "$i|" + [MicroCaptura]::Nome($i)
    }
  } else {
    [void][MicroCaptura]::Gravar($Indice, $Saida, $Sinal, $MaxSegundos)
  }
} catch {
  [Console]::Error.WriteLine("ERRO: " + $_.Exception.Message)
  exit 1
}
`;

const NOME_SCRIPT = "microedcodeai-captura.ps1";

/** Caminho do PowerShell do Windows (evita depender do PATH). */
function executavelPowerShell(): string {
  const sistema = process.env.SystemRoot ?? "C:\\Windows";
  const completo = path.join(sistema, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  try {
    if (fs.statSync(completo).isFile()) {
      return completo;
    }
  } catch {
    /* usa o PATH */
  }
  return "powershell.exe";
}

/** Grava (ou reaproveita) o script de captura na pasta temporária. */
function caminhoScript(): string {
  const destino = path.join(os.tmpdir(), NOME_SCRIPT);
  try {
    if (fs.readFileSync(destino, "utf8") === SCRIPT_CAPTURA) {
      return destino;
    }
  } catch {
    /* ainda não existe */
  }
  // O BOM garante que o PowerShell 5.1 leia o arquivo como UTF-8.
  fs.writeFileSync(destino, "\uFEFF" + SCRIPT_CAPTURA, "utf8");
  return destino;
}

function argumentosBase(modo: string): string[] {
  return [
    "-NoProfile",
    "-NonInteractive",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    caminhoScript(),
    "-Modo",
    modo,
  ];
}

/**
 * Lista os microfones disponíveis pelo índice do dispositivo de captura.
 * Retorna lista vazia fora do Windows ou em caso de falha.
 */
export function listarMicrofones(): Promise<DispositivoAudio[]> {
  return new Promise((resolve) => {
    if (!capturaDisponivel()) {
      resolve([]);
      return;
    }
    const processo = spawn(executavelPowerShell(), argumentosBase("listar"), {
      windowsHide: true,
    });
    let saida = "";
    processo.stdout.setEncoding("utf8");
    processo.stdout.on("data", (dados: string) => {
      saida += dados;
    });
    processo.stderr.on("data", () => {
      /* erros são tratados pela saída vazia */
    });
    processo.on("error", () => resolve([]));
    processo.on("close", () => {
      const dispositivos: DispositivoAudio[] = [];
      for (const linha of saida.split(/\r?\n/)) {
        const texto = linha.trim();
        const separador = texto.indexOf("|");
        if (separador <= 0) {
          continue;
        }
        const indice = Number(texto.slice(0, separador));
        if (!Number.isInteger(indice)) {
          continue;
        }
        const nome = texto.slice(separador + 1).trim() || `Microfone ${indice}`;
        dispositivos.push({ indice, nome });
      }
      resolve(dispositivos);
    });
  });
}

/**
 * Inicia a gravação em um arquivo WAV. Resolve quando a captura está
 * efetivamente ativa (o script avisa com "PRONTO" na saída padrão).
 * `indice` -1 usa o microfone padrão do sistema.
 */
export async function iniciarGravacao(indice: number, arquivo: string): Promise<Gravacao> {
  if (!capturaDisponivel()) {
    throw new Error("Captura de audio disponivel apenas no Windows.");
  }
  const sinalParada = `${arquivo}.parar`;
  try {
    fs.unlinkSync(sinalParada);
  } catch {
    /* sem sinal antigo */
  }

  const processo = spawn(
    executavelPowerShell(),
    [
      ...argumentosBase("gravar"),
      "-Indice",
      String(Number.isInteger(indice) ? indice : -1),
      "-Saida",
      arquivo,
      "-Sinal",
      sinalParada,
      "-MaxSegundos",
      String(DURACAO_MAXIMA_GRAVACAO),
    ],
    { windowsHide: true }
  );

  let saida = "";
  let erro = "";
  processo.stdout.setEncoding("utf8");
  processo.stderr.setEncoding("utf8");
  processo.stdout.on("data", (dados: string) => {
    saida += dados;
  });
  processo.stderr.on("data", (dados: string) => {
    erro += dados;
  });

  await new Promise<void>((resolve, reject) => {
    let concluido = false;
    const encerrar = (acao: () => void) => {
      if (!concluido) {
        concluido = true;
        clearTimeout(prazo);
        acao();
      }
    };
    const prazo = setTimeout(() => {
      try {
        processo.kill();
      } catch {
        /* ignora */
      }
      encerrar(() => reject(new Error("Tempo esgotado ao iniciar o microfone.")));
    }, TEMPO_LIMITE_INICIO_MS);

    processo.stdout.on("data", () => {
      if (saida.includes("PRONTO")) {
        encerrar(resolve);
      }
    });
    processo.on("error", (falha) => encerrar(() => reject(falha)));
    processo.on("close", () => {
      const mensagem = erro.replace(/^ERRO:\s*/i, "").trim();
      encerrar(() => reject(new Error(mensagem || "Falha ao iniciar a gravacao.")));
    });
  });

  return { processo, arquivo, sinalParada };
}

/**
 * Encerra a gravação pelo arquivo-sinal (o script fecha o WAV de forma limpa)
 * e devolve o caminho do arquivo se houver áudio válido.
 */
export async function finalizarGravacao(gravacao: Gravacao): Promise<string | undefined> {
  try {
    fs.writeFileSync(gravacao.sinalParada, "");
  } catch {
    /* o script também para sozinho pelo tempo máximo */
  }

  if (gravacao.processo.exitCode === null) {
    await new Promise<void>((resolve) => {
      let concluido = false;
      const concluir = () => {
        if (!concluido) {
          concluido = true;
          resolve();
        }
      };
      gravacao.processo.once("close", concluir);
      setTimeout(() => {
        try {
          gravacao.processo.kill();
        } catch {
          /* ignora */
        }
      }, 8000);
      setTimeout(concluir, 12_000);
    });
  }

  try {
    fs.unlinkSync(gravacao.sinalParada);
  } catch {
    /* já removido */
  }

  try {
    // Menos de ~1 KB indica arquivo vazio (apenas o cabeçalho WAV).
    return fs.statSync(gravacao.arquivo).size > 1000 ? gravacao.arquivo : undefined;
  } catch {
    return undefined;
  }
}

/** Converte o código do idioma da interface para o esperado pela transcrição. */
export function codigoTranscricao(idioma: string): string {
  const bruto = (idioma ?? "").trim();
  if (!bruto) {
    return "";
  }
  if (bruto.toLowerCase() === "zh-cn") {
    return "zh";
  }
  return bruto.split(/[-_]/)[0];
}

export interface OpcoesTranscricao {
  arquivo: string;
  apiKey: string;
  baseUrl: string;
  model: string;
  idioma?: string;
}

/** Envia o áudio para /audio/transcriptions e devolve o texto reconhecido. */
export async function transcreverAudio(opcoes: OpcoesTranscricao): Promise<string> {
  const base = opcoes.baseUrl.trim().replace(/\/+$/, "");
  if (!base) {
    throw new Error("URL base do provedor não configurada.");
  }
  const url = `${base}/audio/transcriptions`;
  const conteudo = await fs.promises.readFile(opcoes.arquivo);

  const formulario = new FormData();
  formulario.append("file", new Blob([conteudo], { type: "audio/wav" }), "ditado.wav");
  formulario.append("model", opcoes.model.trim() || "whisper-1");
  if (opcoes.idioma) {
    formulario.append("language", opcoes.idioma);
  }
  formulario.append("response_format", "json");

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), 120_000);
  try {
    const resposta = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${opcoes.apiKey}` },
      body: formulario,
      signal: controlador.signal,
    });
    const corpo = await resposta.text();
    if (!resposta.ok) {
      let detalhe = corpo;
      try {
        detalhe = JSON.parse(corpo)?.error?.message ?? corpo;
      } catch {
        /* mantém o corpo bruto */
      }
      throw new Error(`HTTP ${resposta.status}: ${String(detalhe).slice(0, 300)}`);
    }
    const dados = JSON.parse(corpo) as { text?: string };
    return (dados.text ?? "").trim();
  } finally {
    clearTimeout(timer);
  }
}
