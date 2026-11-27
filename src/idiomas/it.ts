import type { TraducaoIdioma } from "../i18n";

/** Traduções em italiano. */
export const it: TraducaoIdioma = {
  appName: "Microed CodeAI",
  appTitleWebview: "Microed CodeAI",

  sidebarTitle: "Microed CodeAI",
  cmdNewChat: "Microed CodeAI: Nuova conversazione",
  cmdOpenSettings: "Microed CodeAI: Configura il provider di IA",
  cmdClearKeys: "Microed CodeAI: Cancella le chiavi API salvate",
  cmdAbout: "Microed CodeAI: Informazioni",
  cmdUnitTest: "Crea o aggiorna il test unitario",
  cmdHistory: "Microed CodeAI: Cronologia conversazioni",

  keysCleared: "microedcode.ai: le chiavi API salvate sono state rimosse.",
  aboutMessage: "microedcode.ai — estensione creata da Microed Sistemas.",
  aboutVisitSite: "Visita il sito (microed.com.br/microedcodeai)",
  historyNoWorkspace: "microedcode.ai: apri una cartella di progetto per vedere la cronologia.",
  historyEmpty: "microedcode.ai: nessuna cronologia salvata in questo progetto.",
  unitTestNoFile: "microedcode.ai: apri un file di codice per generare i test unitari.",

  configTitle: "Configurazione del provider",
  configLanguage: "Lingua",
  configProvider: "Provider di IA",
  configModel: "Modello",
  defaultSystemPrompt: "Sei un assistente di programmazione disponibile. Rispondi sempre in italiano.",
  configModelPlaceholder: "digita il nome del modello",
  configBaseUrl: "URL di base",
  configBaseUrlOptional: "(opzionale)",
  configBaseUrlPlaceholder: "usa il valore predefinito del provider",
  configApiKey: "Chiave API",
  configApiKeyPlaceholder: "incolla qui la tua chiave",
  configApiKeyStatusSaved: "✔ Chiave salvata in SecretStorage",
  configGetApiKey: "Ottieni la chiave API",
  configTemperature: "Temperatura",
  configSystemPrompt: "Istruzione di sistema",
  configApplyAuto: "Applica automaticamente le modifiche ai file",
  configApplyAutoTooltip: "Se attivo, l'IA modifica i file immediatamente. Disattivalo per rivedere e approvare ogni modifica prima di applicarla.",
  configPreviewAuto: "Apri l'anteprima al termine",
  configPreviewAutoTooltip: "Quando un file HTML viene modificato (o è configurato un URL di anteprima), apre la pagina nel browser integrato al termine dell'operazione.",
  configPreviewUrl: "URL di anteprima (progetti con server)",
  configPreviewUrlPlaceholder: "http://localhost:3000 (opzionale)",
  previewTooltip: "Apri l'anteprima nel browser integrato",
  previewButton: "Anteprima",
  proposalPreview: "Anteprima pagina",
  previewNoTarget: "Nessun HTML modificato in questa attività e nessun URL di anteprima configurato.",
  previewFailed: "Impossibile aprire l'anteprima: %s",
  previewUrlDetected: "URL di anteprima rilevata per questo progetto: %s",
  configExecAuto: "Esegui i comandi automaticamente",
  configExecAutoTooltip: "Se attivo, l'agente esegue comandi nel terminale (npm install, npm run dev, test) senza chiedere conferma. Usare con cautela.",
  execConfirm: "Eseguire questo comando nel terminale?\n\n%s",
  execRun: "Esegui",
  execCancel: "Annulla",
  execEmpty: "Nessun comando specificato.",
  execCancelledByUser: "Esecuzione annullata dall'utente.",
  execNoWorkspace: "Nessuna cartella di progetto aperta per eseguire il comando.",
  execStarted: "Comando avviato nel terminale integrato: %s",
  execTimeout: "Comando interrotto dopo %s secondi senza terminare.",
  wvTerminal: "Terminale",
  wvNoOutput: "(nessun output)",
  configSave: "Salva",
  configCancel: "Annulla",
  configSaved: "Configurazione salvata con successo.",

  modelOther: "Altro (digita manualmente)",
  modelBaseUrlPlaceholder: "predefinito: ",
  modelBaseUrlPlaceholderRequired: "inserisci l'URL di base (obbligatorio)",

  chatWelcomeTitle: "Benvenuto in Microed CodeAI",
  chatWelcomeText1: "Chatta con l'IA direttamente in VS Code. Con la <strong>Modalità Agente</strong> attiva, l'IA può analizzare la logica del progetto, leggere i file, proporre la creazione/aggiornamento del codice e aiutare a correggere i bug.",
  chatWelcomeText2: "Clicca sull'icona a ingranaggio per scegliere il provider, il modello e inserire la tua chiave API.",
  chatAgentToggle: "Modalità Agente",
  chatAgentTooltip: "In modalità agente, l'IA legge i file e propone modifiche al codice",
  chatPlaceholder: "Chiedi qualcosa... (Invio per inviare, Shift+Invio per una nuova riga)",
  chatSend: "Invia",
  chatStop: "Interrompi",

  promoTitle: "Scopri Microed CodeAI",
  promoText: "<strong>Microed CodeAI</strong> · soluzioni IA di Microed Sistemas",
  promoCta: "Scopri di più →",

  aboutText: "Informazioni: estensione creata da <strong>Microed Sistemas</strong>",

  proposalApply: "Applica",
  proposalDiff: "Vedi diff",
  proposalReject: "Rifiuta",
  proposalCreateFile: "Crea file: ",
  proposalUpdateFile: "Aggiorna file: ",
  proposalFileCreated: "File creato: ",
  proposalFileUpdated: "File aggiornato: ",
  proposalApplied: "Modifica applicata.",
  proposalError: "Impossibile applicare la modifica a ",
  changesTitle: "Modifiche di questa sessione",
  changesEmpty: "Nessuna modifica da annullare.",
  changesRevert: "Annulla",
  changesRevertAll: "Annulla tutte",
  changesRevertAllConfirm: "Annullare tutte le modifiche di questa sessione? I file torneranno al contenuto precedente.",
  changesTooltip: "Visualizza le modifiche della sessione e annulla",
  changesRevertDone: "Modifica annullata: %s",
  changesRevertAllDone: "%s file ripristinato/i.",
  changesRevertFailed: "Impossibile annullare: %s",
  changesReverted: "Annullata",
  changesCreated: "Creato",
  changesModified: "Modificato",

  agentListing: "Elenco dei file",
  agentReading: "Lettura di %s",
  agentSearching: "Ricerca di \"%s\"",
  agentDiagnostics: "Analisi delle diagnostiche",
  agentDiagnosticsOf: "Analisi delle diagnostiche di %s",
  agentExecuting: "Esecuzione di %s",
  agentRunningCommand: "Esecuzione nel terminale: %s",
  agentEditingFile: "Modifica di %s — segui nella scheda dell'editor",
  agentPreloading: "📂 Ricerca dei file pertinenti...",
  agentContextPreloaded: "Contesto pertinente trovato nel progetto:\n\n%s\n\nUsa queste informazioni per rispondere alla domanda dell'utente.",
  agentAppliedFromMd: "✅ Codice applicato automaticamente dal suggerimento.",

  historyUserApplied: "[L'utente HA APPLICATO la modifica al file %s.]",
  historyFileCreated: "[Il file %s è stato creato automaticamente con il contenuto proposto.]",
  historyFileUpdated: "[Il file %s è stato aggiornato automaticamente con il contenuto proposto.]",

  unitTestTaskSelected: "il frammento di codice selezionato in %s",
  unitTestTaskFile: "il file %s",
  unitTestUserMessage: "Crea o aggiorna il test unitario per %s.",
  unitTestPromptTask: "Attività: crea o aggiorna i test unitari per %s (linguaggio: %s).",
  unitTestGuidelines: "Linee guida:",
  unitTestGuideRead: "- Leggi il file di destinazione e, se necessario, i file correlati per comprendere la logica.",
  unitTestGuideDetect: "- Rileva il framework di test già usato nel progetto (es.: Jasmine/Karma, Jest, Vitest, Mocha, pytest, JUnit, ecc.). Se non esiste, scegli quello più adatto al linguaggio/stack.",
  unitTestGuideUpdate: "- Se esiste già un file di test per la destinazione, AGGIORNALO coprendo i nuovi casi; altrimenti, CREA un nuovo file di test seguendo la convenzione di denominazione del progetto.",
  unitTestGuideCoverage: "- Copri casi di successo, limite ed errore.",
  unitTestGuideLanguage: "- Scrivi i test e i commenti in italiano.",
  unitTestSelectedSnippet: "Frammento selezionato:",

  agentYouAre:
    "Sei un agente di programmazione che ANALIZZA e MODIFICA il codice direttamente nei file del progetto aperto in VS Code. La tua missione è: 1) leggere il codice necessario, 2) individuare cosa deve cambiare, 3) applicare subito la modifica usando il blocco forge:escrever. NON rispondere MAI solo con analisi, suggerimenti o esempi — TERMINA SEMPRE applicando il codice. Rispondi in italiano.",
  agentCapabilities:
    "Puoi leggere file, cercare codice e applicare modifiche direttamente. Quando individui cosa modificare, USA SUBITO il formato seguente — non descrivere il codice, applicalo:\n```forge:escrever caminho=\"src/file.cs\" descricao=\"what changed\"\n<contenuto COMPLETO del file, senza JSON, senza escaping>\n```",
  agentRuleFocoUltimaMensagem:
    "- La cronologia può contenere attività precedenti già completate. Considera sempre l'ULTIMO messaggio dell'utente come l'attività ATTUALE — se ha cambiato argomento, concentrati su di esso e non continuare a riconfermare o ripetere ciò che è già stato fatto in precedenza.",
  agentActionEscrever:
    "- ```forge:escrever caminho=\"src/app.ts\" descricao=\"what changes and why\"``` seguito dal contenuto COMPLETO del file (senza JSON, senza escaping) e chiuso con ```",
  agentWriteNow:
    "ORA implementa le modifiche. Scrivi il codice completo in blocchi markdown con il percorso del file:\n\n```language:path/to/file.cs\n<complete code>\n```\n\nNON analizzare più. NON richiedere altre ricerche. IMPLEMENTA DIRETTAMENTE.",
  agentReminder:
    "⚠️ SMETTI di analizzare. SCRIVI il codice in un blocco markdown con il percorso del file:\n\n```cs:src/File.cs\n<complete code>\n```",
  agentEmit:
    "Per interagire con il progetto, emetti AZIONI in blocchi nel formato esatto:",
  agentMarkdownHint:
    "💡 FORMATO ALTERNATIVO (consigliato): Se preferisci, scrivi semplicemente blocchi markdown normali con il percorso del file nell'intestazione. Esempio:\n```ts:src/MyFile.ts\n// code here\n```\nL'estensione estrae automaticamente i blocchi markdown e applica le modifiche. Inserisci sempre il percorso del file nell'intestazione del blocco.",
  agentReadActions:
    "Azioni di LETTURA/ANALISI (le eseguo io e restituisco il risultato per farti continuare):",
  agentActionListar:
    "- {\"acao\": \"listar\", \"glob\": \"**/*.ts\"}  → elenca i file del progetto (glob opzionale).",
  agentActionLer:
    "- {\"acao\": \"ler\", \"caminho\": \"src/app.ts\"}  → legge il file (usa \"linhaInicio\" e \"linhaFim\" per leggere solo un intervallo, risparmiando contesto). Es.: {\"acao\": \"ler\", \"caminho\": \"src/app.ts\", \"linhaInicio\": 42, \"linhaFim\": 80}",
  agentActionBuscar:
    "- {\"acao\": \"buscar\", \"consulta\": \"myFunction\", \"glob\": \"**/*.ts\"}  → ricerca di testo esatto nel progetto. Usala SEMPRE prima di leggere i file per trovare il codice giusto.",
  agentActionDiagnosticos:
    "- {\"acao\": \"diagnosticos\", \"caminho\": \"src/app.ts\"}  → errori/avvisi dell'editor (ometti il percorso per tutti).",

  agentRules:
    "Strategia di ricerca (segui alla lettera per risparmiare contesto):",
  agentRuleReadFirst:
    "- Usa buscar() per TROVARE il codice prima di ler(). NON leggere MAI i file alla cieca.",
  agentRuleOneAtTime:
    "- Preferisci ler() SOLO l'intervallo necessario (usa linhaInicio/linhaFim). I file di grandi dimensioni sprecano contesto.",
  agentRuleComplete:
    "- In 'escrever', fornisci sempre il contenuto COMPLETO e finale del file. NON usare MAI segnaposto come '<contenuto completo>', '<codice completo>', '// ... resto del codice' o simili — il file verrà scritto esattamente come lo invii.",
  agentRuleExplain:
    "- Se spieghi qualcosa, fallo in al massimo 1 frase breve prima delle azioni. Non rispondere solo con un'analisi.",
  agentRuleFinish:
    "- È VIETATO rispondere solo con analisi, descrizione o suggerimento. Ogni risposta DEVE terminare con un'azione 'escrever' oppure, se mancano ancora informazioni, con un'azione di lettura (ler/buscar/diagnosticos). Non dire mai 'dovrei vedere il resto' senza emettere la corrispondente azione di lettura.",
  agentRuleLimit:
    "- Massimo 3 letture per risposta. Usa buscar() per trovare e ler() solo per confermare.",

  errorNoApiKey:
    "Nessuna chiave API configurata per questo provider. Apri le impostazioni (icona a ingranaggio) e inserisci la chiave.",
  errorNoModel:
    "Nessun modello definito. Configura il modello prima di chattare.",
  errorIaUnknown: "Errore sconosciuto durante la consultazione dell'IA.",
  errorApply: "Impossibile applicare la modifica a %s: %s",
  errorNoWorkspace: "Nessun workspace aperto per applicare la modifica.",
  errorNotReadAction: "Azione \"%s\" non è un'azione di lettura.",
  errorActionFailed: "Impossibile eseguire l'azione: %s",
  errorNoFilesFound: "Nessun file trovato.",
  errorMissingPath: "Parametro 'caminho' mancante.",
  errorNoWorkspaceAgent: "Nessun workspace aperto.",
  errorMissingQuery: "Parametro 'consulta' mancante.",
  errorNoOccurrences: "Nessuna occorrenza di \"%s\".",
  errorNoDiagnosticsFile: "Nessuna diagnostica per il file.",
  errorNoDiagnosticsProject: "Nessuna diagnostica nel progetto.",
  errorTruncatedFile: "\n\n[...file troncato...]",

  backendResult: "### Risultato di %s",
  backendContinue: "Risultati delle azioni richieste:\n\n%s\n\nHai già le informazioni necessarie. APPLICA ora le modifiche usando l'azione 'escrever'. Non chiedere altre letture — implementa.",
  backendContextEditor: "[Contesto dell'editor]",

  wvYou: "Tu",
  wvCopiar: "Copia",
  wvCopiado: "Copiato!",
  wvDiffTitle: "%s (prima ↔ dopo)",

  providerOpenai: "OpenAI",
  providerAnthropic: "Anthropic (Claude)",
  providerDeepseek: "DeepSeek",
  providerGroq: "Groq",
  providerKimi: "Kimi (Moonshot)",
  providerXai: "xAI (Grok)",
  providerMistral: "Mistral",
  providerGemini: "Google Gemini",
  providerOpenRouter: "OpenRouter",
  providerOllama: "Ollama (locale)",
  providerCompativel: "Compatibile con OpenAI",

  diagError: "Errore",
  diagWarning: "Avviso",
  diagInfo: "Info",
  diagHint: "Suggerimento",

  submenuLabel: "Microed CodeAI",

  generationInterrupted: "(generazione interrotta)",
  queueWaiting: "In coda",
  queueCancel: "Annulla questo messaggio dalla coda",
  queueCancelled: "Annullata",
  streamTimeoutError: "Il server ha smesso di rispondere. Controlla la connessione e riprova.",
  audioTooltip: "Invia audio (parla per digitare)",
  audioFallbackLinux: "Dettatura nativa non disponibile su Linux. Installa un microfono e usa la tastiera.",
  audioFallbackWin: "Premi Win+H per dettare (Windows)",
  audioFallbackMac: "Premi Fn due volte per dettare (macOS)",
  audioNotSupportedProvider: "%s non dispone di API di trascrizione. Usa OpenAI, DeepSeek o un provider compatibile per trascrivere l'audio.",
  audioTranscribeError: "Errore di trascrizione: %s",

  refreshModels: "↻",
  refreshModelsTooltip: "Aggiorna l'elenco dei modelli del provider",
  modelsUpdateOk: "✔ Modelli aggiornati con successo",
  modelsUpdateFailed: "⚠ Impossibile aggiornare i modelli (offline o chiave mancante)",

  historyTitle: "Cronologia conversazioni",
  historyToggle: "Cronologia",
  historyToggleTooltip: "Mostra/nascondi la cronologia delle conversazioni",
  historyEmptyList: "Nessuna conversazione salvata in questo progetto.",
  historyBack: "← Torna alla chat",
  historyYou: "Tu",
  historyAssistant: "Assistente",
  historyDeleteConfirm: "Sei sicuro di voler cancellare tutta la cronologia?",
  historyDelete: "Cancella la cronologia",

  aboutTitle: "Informazioni su Microed CodeAI",
  aboutVersion: "Versione",
  aboutPublisher: "Pubblicato da",
  aboutDescription: "Chat con IA integrata in VS Code, con Modalità Agente che legge, analizza e scrive codice per te. Supporto per OpenAI, Anthropic, DeepSeek, Ollama e API compatibili.",
  aboutLinks: "Link",
  aboutProjectsTitle: "I nostri progetti",
  aboutProjectsIntro:
    "Piattaforme di Microed Sistemas. Ogni progetto ha una pagina dedicata — clicca per visitarla.",
  aboutProjectsCta: "Accedi →",
  projEnsaiaDesc:
    "Prova orale con IA: invia il bando, l'annuncio di lavoro o la tesi e sostieni il colloquio a voce alta con due valutatori virtuali.\nAlla fine, ricevi un punteggio da 0 a 10 e esattamente cosa migliorare.",
  projQrmobDesc:
    "Cartello immobiliare con codice QR per vendere o affittare.\nChi passa punta il cellulare e vede subito foto, prezzi e contatti.",
  projSportsmanagerDesc:
    "Gestione completa di campionati e tornei sportivi.\nLeghe, coppe a eliminazione, squadre, referti, formazioni, classifica e classifica marcatori.",
  projAipromptsDesc:
    "Strumenti di IA per generare contenuti creativi.\nTesti, immagini e idee in pochi clic, con prompt pronti all'uso.",
  projSonoraDesc:
    "Brani personalizzati per rendere omaggio a chi ami.\nDigita il nome, scrivi l'omaggio, scegli lo stile e la voce e ricevi la canzone pronta.",
  projEllymeetDesc:
    "Videoconferenza con traduzione vocale in tempo reale.\nOgni partecipante parla nella propria lingua e ascolta gli altri nella lingua che ha scelto.",
  projCupidinDesc:
    "Compatibilità affettiva con intelligenza artificiale.\nQuiz di affinità, analisi delle foto e report dettagliato sulla connessione della coppia.",
  projCodesaiDesc:
    "Estensione di IA per VS Code.\nChat, modalità agente che legge e scrive codice, esecuzione di comandi e anteprima delle pagine.",
  projAskmybaseDesc:
    "Applicazione desktop che collega i tuoi database.\nL'IA comprende lo schema e le regole di business e risponde alle domande in linguaggio naturale.",
  projPlanosDesc:
    "Migliaia di piani di lezione pronti da scaricare.\nAggiornati quotidianamente per tutte le materie e i livelli scolastici.",
  audioButton: "Dettatura vocale",
  audioRecording: "Registrazione… fai clic per fermare",
  audioTranscribing: "Trascrizione dell'audio…",
  audioConfigTitle: "Dettatura vocale (microfono)",
  audioProviderNotice: "La trascrizione vocale dipende dall'IA configurata: funziona con OpenAI (whisper-1, gpt-4o-transcribe) e con API compatibili che offrono /audio/transcriptions (ad es. Groq con whisper-large-v3). Anthropic, DeepSeek e Ollama non offrono questa funzione.",
  audioMicLabel: "Microfono",
  audioRefreshMics: "Aggiorna elenco microfoni",
  audioModelLabel: "Modello di trascrizione",
  audioModelHint: "Ad es. whisper-1 (OpenAI) o whisper-large-v3 (Groq e API compatibili).",
  audioNoDevices: "Nessun microfono trovato",
  audioDefaultMic: "Predefinito di sistema",
  audioPreparing: "Preparazione del microfono…",
  audioWindowsOnly: "La dettatura vocale usa l'acquisizione nativa di Windows ed è disponibile solo su Windows.",
  audioNeedKey: "Imposta la chiave API del provider attuale per usare il microfono.",
  audioNeedBaseUrl: "Imposta l'URL di base dell'API compatibile (che deve offrire /audio/transcriptions) per usare il microfono.",
  audioProviderUnsupported: "Il provider %s non offre la trascrizione vocale. Configura OpenAI o un'API compatibile con /audio/transcriptions per usare il microfono.",
  audioError: "Errore nella dettatura vocale: %s",
  audioNoAudio: "Nessun audio acquisito. Controlla il microfono e riprova.",
  audioEmptyResult: "Impossibile comprendere l'audio. Parla di nuovo.",
  audioOpenSettings: "Apri impostazioni",
  profileEditTooltip: "Modifica modello salvato",
  profileEditing: "Modifica del modello salvato: %s",
  profileSavedLabel: "Modelli salvati",
  profileChoose: "Scegli un modello salvato…",
  profileEmpty: "Niente di salvato: fai clic su Salva per memorizzare la configurazione attuale.",
  profileDeleteTooltip: "Elimina modello salvato",
  profileApplied: "Modello applicato: %s",
  aboutBack: "← Indietro",
};
