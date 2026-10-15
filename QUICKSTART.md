# BrainDoc 2.0 — runnable MVP

This repaired archive restores the missing Electron main process, secure preload bridge, and React renderer. It is a local-first desktop MVP, not the full AI/RAG roadmap described in the original documentation.

## Requirements
- Windows 10/11 (x64)
- Node.js 22.12 or newer and npm

## Run on Windows
1. Extract the ZIP to a normal folder (not inside the ZIP preview).
2. Open that folder in VS Code.
3. In Terminal, run:

   ```powershell
   npm install
   npm run dev
   ```

4. Click **Choose a folder to index**. BrainDoc indexes text-based files such as `.txt`, `.md`, `.json`, `.js`, `.ts`, `.html`, `.css`, `.csv`, `.yaml`, and `.log` up to 2 MB each. Search matches filenames and indexed text. Double-click is not required; click a result to open it with the system's default application.

The index is stored locally in Electron's app data directory in `braindoc.db`. No document contents are uploaded. Hidden folders and common dependency/build folders are skipped. PDFs and DOCX are present as sample fixtures but are not parsed by this MVP yet.

## Build / tests
- `npm run build` builds the desktop app.
- `npm run typecheck` runs TypeScript checks.
- `npm test` runs the included tests; tests from the original archive may reference the planned core API and may need updating for this restored MVP.
- `npm run dist:win` builds a Windows installer on a compatible Windows environment.

## Scope and limitations
This restores a runnable foundation. Semantic vector search, OCR, PDF/DOCX text extraction, Ollama integration, and the originally planned core package are not implemented in this MVP. Search is local substring matching backed by SQLite.
