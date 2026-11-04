# Capybara Coding Companion

This is a separate Windows desktop companion. It leaves the IELTS website and its build pipeline in place, and loads the existing GIF previews directly from `capy-reference/previews/`.

## Local development

Install the Tauri prerequisites for Windows (Rust/Cargo and Microsoft C++ Build Tools), install the root npm dependencies, and make sure the Codex CLI is available on `PATH`.

- `npm run dev:companion` builds/serves the companion frontend in a browser for UI work.
- `npm run tauri:dev` launches the native transparent window and its private stdio Codex App Server child process.
- `npm run tauri:build` creates the Windows NSIS installer.

The global show/hide shortcut is **Ctrl+Alt+Shift+C**. The companion stores the current thread ID, selected working folder, topmost preference, recent event summaries, and task list in local app storage. A task that was submitting or running when the app last closed is marked for review and is never automatically replayed.

The companion owns its own App Server process. It can resume a persisted thread when its ID is known and available in the same Codex home, but it has no supported way to attach to or control the live conversation already open in the Codex desktop app. Approval buttons answer only actual pending JSON-RPC requests delivered by the companion's process; Codex permissions remain in force. The bridge uses child-process stdin/stdout and does not open a network listener. It uses the existing `%USERPROFILE%\.codex` state by default, or respects a configured `CODEX_HOME`.
