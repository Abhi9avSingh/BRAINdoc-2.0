# Testing and verification

## Automated checks

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```

`npm test` runs Vitest with the synthetic fixtures in `tests/fixtures`. The `pretest` script rebuilds `better-sqlite3` for host Node so the native addon ABI matches Vitest. `npm run dev` / `npm start` rebuild it for Electron.

The core test suite currently has **24 passing tests** and covers:

- SQLite initialization, FTS5/migrations, folder registration/removal, cascade cleanup, settings persistence and repair of an unsafe stored endpoint.
- File discovery, file metadata, symlink-outside-root skipping and deterministic SHA-256 change detection.
- PDF/DOCX/TXT/Markdown extraction and page/section-aware chunking.
- Incremental indexing, embedding persistence through a mock Ollama client, modified/renamed/deleted files and keyword-only operation when Ollama fails.
- Float32 serialization/cosine, FTS5 and hybrid ranking, local URL validation, current and legacy Ollama embedding APIs, local chat responses, RAG source references and IPC input/output Zod rejection cases.
- Missing source file and failed directory scan behavior.

## Verification performed in the development environment

This workspace was Linux x64 with Node 20.20.2 and npm 10.8.2. The current project prerequisite is Node 22.12+ for Electron 44 and its rebuild tooling, so this host was below the declared development baseline; npm emitted engine warnings during installation. Despite that, the following checks completed successfully in the current environment and should be rerun on the supported Node baseline:

- `npm run typecheck`: passed for core, Electron, renderer and tests.
- `npm test`: 23 tests passed using local synthetic fixtures and mocked Ollama. Its pretest step rebuilt SQLite for host Node 20.
- `npm run lint`: passed without warnings after cleanup.
- `npm run build`: Electron main, CJS preload and Vite renderer production bundles built successfully.
- `npm run postinstall` / `electron-builder install-app-deps`: rebuilt `better-sqlite3` and `canvas` for Electron 44.7.2 on Linux x64.
- `npm run dist:dir`: produced an unpacked Linux x64 package successfully. This validates packaging on Linux, not the Windows NSIS target.

A full GUI launch was **not** verified in this Linux image: Electron could not start because the image lacks `libnss3.so`. The Windows target, native dialogs, File Explorer behavior and NSIS installer were not run here. A live Ollama instance and OCR binaries were also unavailable, so those integrations are tested by mocks and code paths, not by a real model/OCR engine.

## Windows verification checklist

On a clean Windows 10/11 x64 machine:

1. Install Node 20.18+ and npm; clone/copy the repository and run `npm install`.
2. Run `npm run typecheck`, `npm test`, `npm run lint`, then `npm run dev`.
3. Add only a disposable synthetic test folder. Confirm no other folders are scanned, progress updates, and cancellation works.
4. Test TXT, Markdown, DOCX, text PDF, malformed PDF, unsupported files, an unreadable file, a renamed file, and a deleted file. Confirm originals are untouched.
5. Test keyword search with Ollama stopped. Start Ollama, install one chat and one embedding model manually, select them in Settings, then test embeddings, hybrid search, Q&A source page/section references, summaries and model replacement/rebuild.
6. If validating OCR, install Tesseract and Poppler, enable OCR explicitly, test image text and scanned PDF pages, then inspect temp cleanup and the 40-page message.
7. Test open/reveal with a file inside a registered root; attempt a moved file, removed root and symlink/junction edge case.
8. Run `npm run dist:win`. Install the NSIS artifact on a clean account, start it offline with Ollama stopped, and confirm keyword search plus local database creation works.
9. Inspect Diagnostics for the exact user-data path. Remove an index and confirm that source files remain. Close cleanly before copying or deleting the SQLite database.
