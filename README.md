<div align="center">

<img src="https://microed.com.br/microedcodeai/logof.png" alt="Microed CodeAI" width="96" />

# Microed CodeAI

**The AI that codes with you, inside your editor.**

[![Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/microedsistemas.microedcode-ai?style=flat-square&label=Marketplace&color=5b8cff)](https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/microedsistemas.microedcode-ai?style=flat-square&label=Installs&color=7c5cff)](https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai)
[![Downloads](https://img.shields.io/visual-studio-marketplace/d/microedsistemas.microedcode-ai?style=flat-square&label=Downloads&color=34d399)](https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai)
[![Rating](https://img.shields.io/visual-studio-marketplace/r/microedsistemas.microedcode-ai?style=flat-square&label=Rating)](https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai&ssr=false#review-details)

A complete AI coding agent inside Visual Studio Code: chat with streaming responses, an **Agent Mode** that reads, analyzes, writes and tests code, runs terminal commands with your approval, previews your project and even takes dictation. **11 providers**, **12 languages** and your API keys stored safely on your machine.

`VS Code 1.85+` · `Free` · `Lightweight` · `Your API keys stay secure on your computer`

</div>

---

**Microed CodeAI** brings an AI copilot right into the VS Code sidebar. Chat, ask for analysis and let the **Agent Mode** read, understand and write code for you — choosing the provider and model you prefer, without leaving the editor.

## Table of Contents

- [Features](#-features)
- [What's New in 4.0](#-whats-new-in-40)
- [Screenshots](#-screenshots)
- [Languages](#-languages)
- [Agent Mode](#-agent-mode)
- [Saved Models](#-saved-models)
- [Undo & Change History](#-undo--change-history)
- [Project Preview](#-project-preview)
- [Terminal Commands & Approvals](#-terminal-commands--approvals)
- [Voice Dictation](#-voice-dictation)
- [Conversation History](#-conversation-history)
- [Model List Updates](#-model-list-updates)
- [Supported Providers](#-supported-providers)
- [Privacy & Security](#-privacy--security)
- [Installation](#-installation)
- [Usage](#-usage)
- [Settings](#-settings)
- [Unit Test Generation](#-unit-test-generation)
- [FAQ](#-faq)
- [About](#about)

## ✨ Features

| | Feature | Description |
|---|---|---|
| 💬 | **Sidebar chat** | Chat with AI while coding, with real-time streaming, markdown rendering and a copy button for code blocks. |
| 🤖 | **Agent Mode** | AI reads files, searches code, checks editor diagnostics, writes files and runs terminal commands. |
| ✅ | **You're in control** | Each change becomes a proposal: review with "View diff" and confirm with "Apply". Nothing changes without your approval. |
| ↩ | **Undo changes** | Every change of the session is recorded in memory and can be reverted individually or all at once. Files created by the AI are removed when reverted. |
| 🧩 | **Saved models** | Save up to 30 provider/model combinations and switch between them right from the chat, with edit and delete. |
| 🖥️ | **Project preview** | Detects your dev server (Vite, Next, Nuxt, Angular, React, SvelteKit, Astro, Vue CLI) and opens the preview in VS Code's built-in browser. |
| ⌨️ | **Terminal commands** | The agent can run `npm install`, tests and dev servers — with an approval card right inside the chat, or "allow all" if you prefer. |
| 🎙️ | **Voice dictation** | Speak your prompt: audio is transcribed by Whisper-compatible endpoints, with microphone selection. |
| 🧪 | **One-click tests** | Select a snippet or file and generate (or update) unit tests covering success, edge and error cases. |
| 🔌 | **Your AI, your choice** | OpenAI, Anthropic, DeepSeek, Groq, Kimi, xAI, Mistral, Gemini, OpenRouter, Ollama or any OpenAI-compatible API. |
| 🌐 | **12 languages** | PT, EN, ES, FR, DE, IT, JA, KO, ZH, RU, AR (RTL) and HI — auto-detected from VS Code, switchable anytime. |
| 🎛️ | **Tabbed settings** | "Model & provider" and "Other settings" tabs, with provider validation before you start chatting. |
| 🌡️ | **Smart temperature** | Reasoning models (GPT-5 family, o1/o3/o4) are always sent with the supported temperature; Anthropic is capped at 1. |
| 📋 | **Conversation history** | Conversations are saved automatically and can be accessed, restored and deleted via the history panel. |
| 🔄 | **Updatable model list** | ↻ button to refresh the model list via a public JSON, with automatic local caching. |
| 🔒 | **Privacy first** | API keys are securely stored in VS Code's SecretStorage, on your own computer. |

## 🆕 What's New in 4.0

- **Saved models in the chat** — pick a previously configured provider/model from a dropdown, edit or delete it without opening the settings panel.
- **Undo & change history** — a ↩ button in the status bar lists every change of the session, with *Revert* per file and *Revert all*.
- **Per-project preview URL** — stored in the project's `.vscode/settings.json`, auto-detected for the most popular frameworks (including custom ports) and opened in the built-in browser when a task finishes.
- **In-chat command approval** — terminal commands show a card with the full command plus **Run** / **Cancel** and **"Allow all and stop asking"**, which is persisted in your settings.
- **Voice dictation** — microphone button with device selection and a clear warning when the configured provider does not support transcription.
- **12 languages** — Spanish, French, German, Italian, Japanese, Korean, Chinese, Russian, Arabic (RTL) and Hindi added to Portuguese and English.
- **Provider validation on save** — the extension makes a minimal request and shows API errors (invalid key, unknown model, unsupported parameter) directly in the settings panel.
- **Tabbed settings** — "Model & provider" and "Other settings", plus a larger system prompt field.

## 🌐 Languages

The interface is available in **12 languages**: Portuguese (PT-BR), English, Spanish, French, German, Italian, Japanese, Korean, Chinese (Simplified), Russian, Arabic (with right-to-left layout) and Hindi.

The language is auto-detected from VS Code, and you can switch at any time via the selector in the settings panel (*Other settings* tab).

> Also available via the `microedcodeai.idioma` setting (`auto`, `pt`, `en`, `es`, `fr`, `de`, `it`, `ja`, `ko`, `zh-CN`, `ru`, `ar`, `hi`).

All extension texts are translated: settings panel, chat, buttons, error messages, agent actions and more.

## 📸 Screenshots

### Chat & Agent Mode
![Chat with Agent Mode](https://microed.com.br/microedcodeai/chat.png)

### Settings Panel
![Settings Panel](https://microed.com.br/microedcodeai/config.png)

### Conversation History
![History Panel](https://microed.com.br/microedcodeai/history.png)

### Unit Test Generation
![Unit Test Generation](https://microed.com.br/microedcodeai/test.png)

## 🤖 Agent Mode

With **Agent Mode** enabled (toggle in the bottom bar of the panel), Microed CodeAI works in steps: it investigates the codebase, gathers the necessary context and reasons until proposing the best solution — like a pair programming partner that never sleeps.

- **Analyzes project logic** — lists and reads files, searches code snippets
- **Diagnoses bugs** — checks editor errors and warnings
- **Creates and updates code** — proposes full file content for new or existing files
- **Runs terminal commands** — `npm install`, tests, dev servers and other commands, with your approval
- **Uses editor context** — automatically considers the active file and selection

The AI works in steps: it requests to read files, receives the content and continues reasoning until proposing the solution. Changes appear as cards with **Apply**, **View diff** and **Reject** buttons.

> **You decide the automation level.** By default, changes are applied automatically. Disable *"Apply changes automatically"* in settings to review and approve each change before it touches your files.

## 🧩 Saved Models

Configure a provider once and reuse it whenever you want:

- The chat screen has a **saved model selector**; switching reuses the stored provider, model, base URL and temperature.
- **Edit** reopens the settings panel with that profile loaded (saving updates the same entry).
- **Delete** removes it from the list (up to 30 saved profiles).
- Each profile is identified by `provider · model · base URL`, so you can keep, for example, GPT-5.4 for planning and a local Ollama model for quick tasks.

## ↩ Undo & Change History

Every change made by the AI during the session is kept in memory so you can go back safely:

- The **↩ button** in the bottom bar shows how many changes are pending.
- The **Changes panel** lists each modified/created file with the time of the change.
- **Revert** restores a single file; **Revert all** restores every file to the state before the first change of the session.
- Files created by the AI are removed when the change is reverted.
- The change history is per session and does not touch your Git history.

## 🖥️ Project Preview

Instead of configuring a single URL for the whole editor, Microed CodeAI stores the preview URL **per project**:

- Saving the URL writes it to `.vscode/settings.json` (`microedcodeai.previaUrl`, resource scope), so each project keeps its own address.
- When a new project is detected, the extension reads `package.json` and suggests the right address: Vite/SvelteKit `5173`, Next/Nuxt/React `3000`, Angular `4200`, Astro `4321`, Vue CLI `8080` — including custom ports from `--port`, `-p` or `PORT=`.
- When a task finishes (and *Open preview automatically* is on), the page opens in VS Code's built-in browser.
- HTML files changed by the agent can also be previewed from the proposal card.

## ⌨️ Terminal Commands & Approvals

The agent can run commands such as `npm install`, `npm test` and `npm run dev`:

- By default every command shows a **card inside the chat** with the full command and the buttons **Run** and **Cancel** — no native modal dialogs.
- Check **"Allow all commands and stop asking"** to authorize everything from then on; the choice is saved in `microedcodeai.executarComandosAutomaticamente`.
- Long-running commands are started in the integrated terminal.
- You can always cancel the task while waiting for approval; the pending card is closed automatically.

## 🎙️ Voice Dictation

- Click the **microphone** button in the chat bar to record, then send the transcribed text as your prompt.
- Select the input device in the settings panel (or leave it empty to use the system default).
- Transcription uses the `/audio/transcriptions` endpoint (e.g. OpenAI `whisper-1`, or a compatible service configured in `microedcodeai.audioModel`).
- If the configured provider does not offer transcription, the extension shows a clear warning with a shortcut to the settings.

## 📋 Conversation History

All conversations are automatically saved in the project (`.microedcodeai/historico.json`). The history panel (📋 button in the bottom bar) allows you to:

- **View all conversations** grouped by date, from newest to oldest
- **Restore a conversation** — click any item to load it back into the chat
- **Delete history** — "Delete history" button with confirmation dialog
- **Open with the last conversation** — on startup, the extension automatically loads the most recent conversation

## 🔄 Model List Updates

The model list can be updated without reinstalling the extension:

1. Click the **↻** button next to the model selector in the settings panel
2. The extension fetches the updated list from the public JSON at `microed.com.br/microedcodeai/modelos.json`
3. The result is **saved to local cache** (`.microedcodeai/modelos.json`) and persists between sessions
4. Models are sorted from newest to oldest

If the public URL is unavailable, the extension uses the built-in fallback (`media/modelos.json`).

## 🔌 Supported Providers

Choose the provider and model in the settings panel — or save several profiles and switch from the chat.

- 🟢 **OpenAI**
- 🟣 **Anthropic / Claude**
- 🔵 **DeepSeek**
- ⚡ **Groq**
- 🌙 **Kimi / Moonshot**
- ✖️ **xAI / Grok**
- 🐈 **Mistral**
- ✨ **Google Gemini** (OpenAI-compatible endpoint)
- 🔀 **OpenRouter**
- 🦙 **Ollama** (local)
- ⚙️ **OpenAI Compatible** — LM Studio, Together, vLLM and other services that follow the OpenAI format

With **Ollama**, run models 100% locally — no API key required and, if desired, fully offline.

> Saving a provider runs a minimal validation request, so wrong keys, unknown models or unsupported parameters (like an invalid temperature) are reported immediately in the settings panel.

## 🔒 Privacy & Security

- API keys are stored in **VS Code's SecretStorage**, securely kept on your own computer — never in project files.
- Nothing is sent to any server other than the AI provider **you** configure.
- In manual approval mode, **no file is changed without your confirmation**.
- Terminal commands are approved by you inside the chat, unless you explicitly choose "allow all and stop asking".

## 🚀 Installation

**From the Marketplace:** visit [**Microed CodeAI on the VS Code Marketplace**](https://marketplace.visualstudio.com/items?itemName=microedsistemas.microedcode-ai) and click **Install**.

**From VS Code:** open the **Extensions** tab (`Ctrl+Shift+X`), search for **Microed CodeAI** and click **Install**.

**From the terminal:**

```bash
code --install-extension microedsistemas.microedcode-ai
```

## ▶️ Usage

1. Click the **Microed CodeAI** icon in the activity sidebar.
2. Click the gear icon and configure the provider, model and API key in the **Model & provider** tab.
3. Press **Save** — the extension validates the connection and reports any problem right there.
4. Start chatting. Switch between saved models using the selector above the input box.

For Ollama, just have the local server running (`http://localhost:11434`); no API key is needed.

## ⚙️ Settings

Available under `Settings → Extensions → Microed CodeAI` (or directly in the extension panel):

| Setting | Default | Description |
|---|---|---|
| `microedcodeai.providerType` | `openai` | AI provider (OpenAI, Anthropic, DeepSeek, Groq, Kimi, xAI, Mistral, Gemini, OpenRouter, Ollama or compatible). |
| `microedcodeai.model` | `gpt-5.4-mini` | Model name (e.g. `gpt-5.4-mini`, `claude-sonnet-4-6`, `deepseek-v4-flash`, `llama3.3`). |
| `microedcodeai.baseUrl` | *(empty)* | API base URL. Uses the provider default when empty. |
| `microedcodeai.idioma` | `auto` | Interface language (`auto` = detect from VS Code, plus `pt`, `en`, `es`, `fr`, `de`, `it`, `ja`, `ko`, `zh-CN`, `ru`, `ar`, `hi`). |
| `microedcodeai.systemPrompt` | *(i18n)* | System instruction sent to the model (default follows the language). |
| `microedcodeai.temperature` | `0.7` | Sampling temperature (creativity) from `0` to `2`; automatically fixed at `1` for reasoning models. |
| `microedcodeai.modoAgente` | `true` | Allows the AI to read files, analyze logic and propose code. |
| `microedcodeai.aplicarAutomaticamente` | `true` | Applies changes immediately. Disable to review each change. |
| `microedcodeai.previaAutomatica` | `true` | Opens the project preview in the built-in browser when a task finishes. |
| `microedcodeai.previaUrl` | *(empty, per project)* | Preview URL of the current project (e.g. `http://localhost:5173`), saved in `.vscode/settings.json`. |
| `microedcodeai.executarComandosAutomaticamente` | `false` | Runs terminal commands without asking. Enable it from the chat card ("Allow all and stop asking") or in settings. |
| `microedcodeai.microfone` | *(empty)* | Microphone device used for dictation. Empty uses the system default. |
| `microedcodeai.audioModel` | `whisper-1` | Transcription model used by `/audio/transcriptions`. |

## 🧪 Unit Test Generation

Right-click a file (or a selected snippet) and choose **"Create or update unit test"**. Microed CodeAI detects the project's test framework, creates or updates the test file following the project convention and covers success, edge and error cases.

## ❓ FAQ

**Is Microed CodeAI free?**
Yes. The extension is free. You only need an API key from the AI provider you choose (or use Ollama, which runs locally without a key).

**Is the extension available in other languages?**
Yes. The interface is available in 12 languages (PT, EN, ES, FR, DE, IT, JA, KO, ZH, RU, AR and HI), with auto-detection from VS Code and a manual selector in the settings panel.

**Are my API keys secure?**
Yes. Keys are stored in VS Code's SecretStorage, securely kept on your own computer — never in project files.

**Does the AI change my files without permission?**
You decide. In manual approval mode, each change becomes a proposal with "Apply", "View diff" and "Reject" buttons. In automatic mode, every change is recorded and can be reverted individually or all at once.

**Can I undo changes made by the AI?**
Yes. The ↩ button in the bottom bar opens the change history of the session, where you can revert one file or all of them. Files created by the AI are removed when reverted.

**Does the agent run terminal commands?**
Yes, with your approval. Commands appear as a card inside the chat with **Run** and **Cancel**; you can also choose "Allow all and stop asking", which is saved in your settings.

**How does the project preview work?**
The preview URL is stored per project in `.vscode/settings.json`. The extension detects the dev server of Vite, Next, Nuxt, Angular, React, SvelteKit, Astro and Vue CLI (including custom ports) and opens the page in VS Code's built-in browser when a task finishes.

**Can I dictate instead of typing?**
Yes. Use the microphone button in the chat bar. Configure the device in settings; transcription uses a Whisper-compatible `/audio/transcriptions` endpoint.

**Are conversations saved?**
Yes. History is saved automatically in the project. Use the 📋 button in the bottom bar to access, restore or delete previous conversations.

**How do I update the AI model list?**
Click the ↻ button next to the model selector in the settings panel. The extension fetches the latest list from the public JSON and saves it to local cache.

**Which AI models are supported?**
OpenAI, Anthropic/Claude, DeepSeek, Groq, Kimi/Moonshot, xAI/Grok, Mistral, Google Gemini, OpenRouter, Ollama (local) and any OpenAI-compatible API, such as LM Studio, Together and vLLM.

**Do I need internet?**
For cloud providers, yes. With Ollama you can run models locally and work completely offline.

## About

Extension created by **Microed Sistemas**.
🔗 [microed.com.br/microedcodeai](https://microed.com.br/microedcodeai)
