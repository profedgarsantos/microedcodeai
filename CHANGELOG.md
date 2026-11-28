# Changelog

All notable changes to **Microed CodeAI** will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and this project adheres to [Semantic Versioning](https://semver.org/).

## [4.0.6] - 2026-11-28

### Fixed
- The chat model selector shows only the model name (e.g. `deepseek-v4-flash`); the full
  label (provider · model · base URL) is available as a tooltip.
- The status bar no longer stretches past the panel width: the model name stays on one line
  and is truncated with an ellipsis.

## [4.0.5] - 2026-11-28

### Added
- **Saved models in the chat**: selector with the providers/models already configured (up to 30),
  with edit and delete right on the chat screen.
- **Undo changes**: every change in the session is recorded in memory and can be reverted
  individually or in bulk from the changes panel (↩ button in the bottom bar).
  Files created by the AI are removed again when reverted.
- **Per-project preview**: preview URL saved in `.vscode/settings.json` (project scope) and
  automatically detected for Vite, Next, Nuxt, Angular, React (CRA), SvelteKit, Astro and
  Vue CLI — including custom ports (`--port`, `-p`, `PORT=`). The page opens in VS Code's
  built-in browser when the task completes.
- **Agent-run terminal commands**, with approval inside the chat: a card with the command and
  the **Run** / **Cancel** buttons, plus **"Allow all and stop asking"** — the choice is saved
  in the settings.
- **Voice dictation**: microphone button with transcription via `/audio/transcriptions`
  (e.g. Whisper), microphone selection and an explicit warning when the configured provider
  does not offer transcription.
- **Tabbed settings panel**: *Model and provider* and *Other settings*.
- **Provider validation on save**: a minimal request checks the key, model, URL and other
  parameters; API errors are shown in the panel itself before using the chat.
- **Smart temperature**: reasoning models (GPT-5 family and o1/o3/o4) are always sent with
  `temperature: 1`; Anthropic is capped at 1. The slider is automatically locked for these models.
- **Six new providers**: Groq, Kimi/Moonshot, xAI/Grok, Mistral, Google Gemini and OpenRouter —
  in addition to OpenAI, Anthropic, DeepSeek, Ollama and compatible APIs.
- **Ten new languages**: Spanish, French, German, Italian, Japanese, Korean, Chinese, Russian,
  Arabic (with RTL support) and Hindi — 12 languages in total.
- **View diff** shortcut for proposals that were applied automatically.

### Changed
- *System Prompt* field enlarged in the settings panel.
- Dynamically generated texts (selectors, warnings, statuses and cards) are re-rendered when
  the language changes.
- Project description and marketing materials updated with the 4.0 features.

### Fixed
- `400 invalid_request_error` temperature error when using reasoning models (e.g. GPT-5).
- **View diff** button that did not open the comparison when a change was applied automatically.
- Texts that stayed in the previous language after switching the interface language.

## [0.1.0] - 2026-06-21

### Added
- AI chat sidebar integrated into VS Code, with streaming responses, markdown rendering and a copy button for code blocks.
- **Agent Mode**: the AI reads files, searches the code, checks diagnostics (bugs) and proposes creating/updating files.
- Change proposals with **Apply**, **View diff** and **Reject**, plus an option to apply automatically.
- Unit test generation and updates from the editor context menu.
- Support for multiple providers: OpenAI, Anthropic/Claude, DeepSeek, Ollama (local) and any OpenAI-compatible API.
- Secure storage of API keys in VS Code's SecretStorage.
- Per-project conversation history.
- Brazilian Portuguese interface.
