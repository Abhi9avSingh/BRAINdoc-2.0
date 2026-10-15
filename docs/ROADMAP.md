# Implementation status and next steps

## Implemented in this repository

- Electron main/preload/renderer foundation with secure IPC, validation and CSP.
- SQLite schema/migration, folder/file/job/settings/error persistence, FTS5 and persistent Float32 vectors.
- Explicit folder selection, incremental file scanning, hashing, unchanged-file reuse, unique-hash rename handling, completed-scan deletion detection, progress and cancellation.
- Local PDF, DOCX, TXT and Markdown extraction; chunking with page/section references; metadata-only handling for other types.
- Ollama loopback model discovery, embedding/chat requests, explicit model configuration and model-change re-embedding workflow.
- Filename, FTS5, cosine semantic retrieval and reciprocal-rank hybrid ranking.
- Evidence-grounded Q&A, file summaries and source references created from indexed metadata.
- Optional Tesseract OCR for image text and optional Tesseract + Poppler scanned-PDF OCR. OCR remains disabled until the user opts in.
- Search/library/folders/activity/preview/assistant/settings/diagnostics views and actions to open/reveal source files.
- Automated tests with synthetic fixtures, type checking, linting and production bundle build.

## Not implemented (do not treat as available)

- Vision model descriptions, visual embeddings or visual semantic search.
- XLSX/PPTX content extraction.
- Audio transcription, video frame extraction, media timestamps or FFmpeg/Whisper integration.
- PaddleOCR integration or OCR language selection.
- Approximate-nearest-neighbor or SQLite vector extension; current semantic search is a lazy linear scan.
- Database encryption, app lock, multi-user profiles, secure erasure, backup UI, update service or cloud sync.
- Performance benchmarks, large-corpus stress tests, Windows installer execution and automated Windows end-to-end UI tests.

## Recommended next development steps

1. Run the packaged app on clean Windows 10/11 x64 machines. Verify native folder selection, long paths, ACL failures, removable drives, file open/reveal, high-DPI layouts and NSIS install/uninstall.
2. Run an Ollama integration matrix against current stable Ollama builds: missing runtime/model, chat-only model, embedding model, warm/cold model, context limits, cancellation and embedding-model replacement.
3. Test OCR on synthetic and consented scanned samples on Windows with several page sizes, Poppler versions, missing English data, process cancellation and temp cleanup.
4. Add stress fixtures and measured benchmarks for large folders, large PDFs, many embeddings and low-RAM machines. Use measurements before setting corpus size claims.
5. Decide whether large indexes warrant a SQLite vector extension or ANN index; preserve the `VectorIndex` boundary and model/dimension metadata.
6. Add durable migration-forward tests and a controlled backup/restore flow before relying on the local database for long-term personal archives.
7. Consider a local OS encryption strategy and formal threat-model review if BrainDoc will handle highly sensitive data.
8. Add multimodal pipelines only with explicit local dependencies, cancellation/resource budgets and fixtures that prove the capability.
