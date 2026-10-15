# BrainDoc architecture

## Process boundaries

```text
Renderer (React / TypeScript)
  └─ window.brainDoc (small typed API; no Node, no direct filesystem access)
      └─ preload (contextBridge + ipcRenderer.invoke)
          └─ main process IPC handlers (Zod validation)
              └─ BrainDocService / IndexService / SearchService / RagService
                  ├─ approved filesystem roots and parsers
                  ├─ SQLite with FTS5 and persisted vector blobs
                  ├─ loopback-only Ollama client
                  └─ optional Tesseract + Poppler child processes
```

No Express server is used. The renderer cannot submit arbitrary paths to open/reveal IPC; it sends an indexed `fileId`. The main process loads that record, confirms the file remains a regular file within a registered root, resolves its real path, and then calls Electron `shell`.

## Repository map

- `apps/desktop/electron/main.ts`: BrowserWindow lifecycle, renderer URL policy, CSP, data location and service composition.
- `apps/desktop/electron/preload.ts`: narrow `BrainDocApi` bridge; no generic IPC or filesystem API is exposed.
- `apps/desktop/electron/ipc/`: Zod input schemas and named IPC handlers.
- `apps/desktop/renderer/`: Vite entry, React pages/components, local design system.
- `packages/core/src/BrainDocService.ts`: file actions, settings, diagnostics and orchestration.
- `packages/core/src/scanner/`: recursive, symlink-skipping discovery and streaming SHA-256.
- `packages/core/src/extractors/`: PDF.js, Mammoth DOCX, TXT/Markdown extraction and size limits.
- `packages/core/src/ocr/`: optional Tesseract/Poppler detection and OCR subprocesses.
- `packages/core/src/indexing/`: incremental file processing, chunking, embedding batches, job progress and cancellation.
- `packages/core/src/database/`: SQLite schema, migration, FTS triggers, records and local settings.
- `packages/core/src/embeddings/`: Float32 serialization, cosine similarity and the persistent vector-index abstraction.
- `packages/core/src/search/`: filename/FTS/semantic retrieval and reciprocal-rank fusion.
- `packages/core/src/ollama/`: local tags, embedding and chat API calls; no model-pull endpoint is implemented.
- `packages/core/src/rag/`: evidence selection, untrusted-context instructions and application-owned source references.
- `tests/`: synthetic fixtures and automated core/IPC validation tests.

## Index lifecycle

1. The user selects a folder with Electron's native folder picker. Main resolves and registers the real directory; no renderer-supplied path is accepted.
2. The scanner walks descendants without following symbolic links or junctions. A scan records whether directory enumeration completed. Errors are recorded without aborting other directories.
3. Each discovered file is rechecked, streamed through SHA-256, and compared with its existing path/hash. Unchanged content reuses extracted chunks and embeddings. A unique matching hash may preserve a file ID through a rename within the same folder. Ambiguous duplicate hashes are not automatically treated as renames.
4. Supported files are extracted locally. PDF embedded text is preferred; low-text PDFs are marked as likely scanned and optionally passed to local OCR. Unsupported types keep metadata for filename search.
5. Extracted units are chunked with page/section references. Chunk rows and FTS5 trigger updates are committed to SQLite. Ollama embedding requests are sent in small batches only if a configured model is installed/reachable.
6. If a scan is incomplete, unobserved rows are retained. If a scan completes, records for missing paths are removed from the index, never from disk.
7. Jobs are sequential to limit resource use. Cancellation is checked between scan/file/page/embedding boundaries; OCR child processes receive an abort signal. A later reindex is incremental.

## Persistence model

SQLite lives at `<Electron userData>/data/braindoc.sqlite` and uses foreign keys, WAL, a 5-second busy timeout and `synchronous=NORMAL`. Schema migration version 1 creates:

- `indexed_folders`: approved real roots.
- `files`: stable IDs, folder/path keys, metadata, content hash, status and parser warning/error.
- `chunks`: ordered extracted text, chunk offsets, page/section refs, Float32 embedding blob, model name and embedding status.
- `chunks_fts`: SQLite FTS5 content/filename/path table, maintained by triggers on chunk and file metadata changes.
- `indexing_jobs`: persistent progress history.
- `settings`: local serialized application preferences.
- `processing_errors`: stage, local file/folder reference, bounded error message and timestamp.

Removing a folder cascades its file/chunk/FTS/error records. Jobs retain history with the folder reference set to null. No original file is stored in SQLite.

## Search and vectors

Filename candidates, FTS5 candidates and semantic candidates are ranked independently. Search tries an all-terms FTS expression first, then a broader OR expression if no keyword candidates match. Results are merged with reciprocal-rank fusion (`1 / (60 + rank)` per retrieval list); raw BM25 and cosine scores are never added together. A filename match can be returned even when no text was extracted.

Embedding vectors are stored as little-endian Float32 BLOBs with their model identity. A model change clears old vectors and marks chunks pending. Semantic retrieval encodes the query with the current embedding model and lazily iterates matching SQLite rows, decoding one vector at a time and retaining only top candidates. This avoids loading the entire vector corpus into memory but has linear CPU/disk cost as the corpus grows. The `VectorIndex` interface allows a future SQLite extension or approximate-nearest-neighbor implementation.

## RAG path

The assistant sends the user question to `SearchService`, retrieves at most eight file-level results, and builds context only from those returned chunks. Context is capped at 18,000 characters. Document excerpts are treated as untrusted data; the model is told to ignore instructions in them and answer only from evidence. Source filename, page/section and excerpt cards are built from database records after generation, not parsed from model text. With no extracted evidence, BrainDoc does not call the model and returns an insufficient-evidence response.

Document summaries use a single file's chunks, sampled evenly across the file (up to 12 chunks) and capped to the same context limit. The model's summary is not a substitute for the original document.

## Runtime model connectivity

The Ollama client validates loopback hostnames only, uses a fixed set of API paths, rejects redirects, has request timeouts and supports abort signals for embedding/chat work. There is no arbitrary URL fetch, cloud provider fallback, or model pull call. OCR invokes local executables with argument arrays (no shell interpolation) and cleans temporary rendered PDF images.
