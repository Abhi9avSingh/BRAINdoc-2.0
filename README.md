
# 🧠 BRAINdoc-2.0

> **Your AI-powered personal search assistant — built for your device, designed with privacy in mind.**

Brain-Doc is a **Windows-first, local-first AI personal assistant** that helps users find their digital files using natural language.

Instead of manually searching through folders, users can simply describe what they're looking for:

> 🔍 *"Find the photo from my college hackathon."*

> 📄 *"Find my internship offer letter."*

> 🎥 *"Show me the video I recorded during the hackathon."*

Brain-Doc is designed to understand and search across **documents, images, videos, and other personal files** stored on the user's device.

---

## 🚀 Vision

Modern devices contain thousands of files scattered across folders, downloads, photos, documents, and applications.

Traditional file search depends heavily on:

* File names
* Folder locations
* File extensions
* Exact keywords

Brain-Doc aims to make personal file discovery **semantic and conversational**.

Instead of remembering **where** something was stored, users describe **what they remember about it**.

### Traditional Search

```text
Documents
   └── College
        └── Hackathon
             └── IMG_2026_0821.jpg
```

### Brain-Doc

```text
User:
"Find the photo from my hackathon."

                ↓

        Brain-Doc understands
              the query

                ↓

       Searches local index

                ↓

       Finds relevant files

                ↓

        Opens the original
             file
```

---

# 🔒 Privacy First

Privacy is a fundamental design principle of Brain-Doc.

Your personal files may contain:

* Personal photographs
* Identity documents
* Financial information
* Academic documents
* Work files
* Private conversations
* Videos and recordings

Brain-Doc is therefore designed around a **local-first architecture**.

### Core principle

> **Access the user's data for processing without requiring permanent storage of the user's original files on a central server.**

Brain-Doc is designed to:

* Keep original files in their existing locations
* Avoid unnecessarily duplicating personal files
* Process and index data locally where possible
* Store search/index information locally
* Allow users to explicitly choose which folders are indexed
* Minimize data sent outside the device

### Important

Brain-Doc should **not claim that data never leaves the device** unless the implementation guarantees this.

If cloud-based AI services are used, users should be explicitly informed about what information is transmitted.

---

# 🖥️ Windows First

Brain-Doc is initially being designed for **Windows**.

The first version is planned as a desktop application rather than a traditional web application.

### Planned architecture

```text
┌──────────────────────────────────────────────┐
│                  Windows PC                  │
│                                              │
│  Documents   Photos   Videos   Downloads     │
│       │          │        │         │        │
│       └──────────┴────────┴─────────┘        │
│                    │                         │
│                    ▼                         │
│             File Indexer                    │
│                    │                         │
│                    ▼                         │
│          Content & Metadata                 │
│             Processing                       │
│                    │                         │
│          ┌─────────┴─────────┐               │
│          ▼                   ▼               │
│    Text Embeddings     Image Embeddings      │
│          │                   │               │
│          └─────────┬─────────┘               │
│                    ▼                         │
│              Local Index                     │
│                    │                         │
│                    ▼                         │
│             Semantic Search                  │
│                    │                         │
│                    ▼                         │
│              Brain-Doc UI                    │
│                                              │
└──────────────────────────────────────────────┘
```

---

# 🧩 Core Features

## 📁 Local File Discovery

Brain-Doc scans user-selected directories and creates an intelligent index of available files.

Potential supported content includes:

* PDF
* DOCX
* TXT
* Images
* Videos
* Audio
* Other supported file types

Users should be able to choose which folders Brain-Doc can access.

---

## 🔎 Natural Language Search

Users don't need to remember exact filenames.

For example:

```text
"Find my HackVSIT certificate"
```

```text
"Find the photo where I was wearing a black shirt"
```

```text
"Find the PDF containing my internship offer"
```

```text
"Show me the video from my college event"
```

Brain-Doc converts these descriptions into searchable representations and retrieves the most relevant files.

---

# 🧠 Semantic Search

Traditional search:

```text
"hackathon"
```

Only looks for matching keywords.

Brain-Doc aims to understand meaning:

```text
"Find the certificate I received after
 reaching the finals of my college hackathon."
```

The system can potentially use:

* File names
* File metadata
* Extracted text
* OCR results
* Text embeddings
* Image embeddings
* Semantic similarity

to find relevant results.

---

# 🖼️ Multimodal Search

Brain-Doc is designed to search beyond text.

### Documents

```text
PDF / DOCX / TXT
        ↓
   Text Extraction
        ↓
      Chunking
        ↓
    Embeddings
```

### Images

```text
Image
  ↓
 ┌───────────────┐
 ↓               ↓
OCR          Visual Analysis
 ↓               ↓
Text         Image Embedding
 └───────┬───────┘
         ↓
      Search
```

### Videos

Future processing may include:

```text
Video
  ↓
Metadata
  ↓
Audio Transcription
  ↓
Key Frames
  ↓
OCR / Visual Analysis
  ↓
Semantic Index
```

---

# 🤖 RAG & AI Assistant

RAG is **not the primary purpose of Brain-Doc**.

Brain-Doc's primary purpose is **finding personal information and files**.

RAG becomes useful when the user wants Brain-Doc to **answer questions using the information it has found**.

### Example

User:

> "When did I participate in HackVSIT?"

Brain-Doc:

```text
User Query
    ↓
Semantic Search
    ↓
Relevant Files
    ↓
Extract Relevant Content
    ↓
RAG Pipeline
    ↓
LLM
    ↓
Answer
```

Therefore:

**Semantic Search → Find things**

**RAG → Understand retrieved information and answer questions**

---

# 🏗️ Planned Technology Stack

The project is being designed around:

### Frontend

* React.js
* TypeScript
* Vite
* Tailwind CSS

### Desktop

* Electron

### Backend

* Node.js
* Express.js
* Local REST APIs

### Local Storage

* SQLite
* Local metadata/index storage

### AI

* Embedding models
* Vector search
* RAG
* LLMs
* OCR
* Multimodal processing

### Development Tools

* Git
* GitHub
* VS Code

> Technologies will be added as they are actually implemented.

---

# 📂 Planned Backend Structure

```text
backend/
│
├── src/
│   ├── config/
│   │   ├── db.js
│   │   └── env.js
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── document.controller.js
│   │   └── search.controller.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── document.routes.js
│   │   └── search.routes.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   └── File.js
│   │
│   ├── middleware/
│   │   └── auth.middleware.js
│   │
│   ├── services/
│   │   ├── fileIndexer.service.js
│   │   ├── document.service.js
│   │   ├── embedding.service.js
│   │   ├── vector.service.js
│   │   └── llm.service.js
│   │
│   └── app.js
│
├── server.js
└── package.json
```

This structure may evolve as the project develops.

---

# 🔄 How Brain-Doc Works

### 1. Select folders

The user chooses which folders Brain-Doc can access.

```text
☑ Documents
☑ Pictures
☑ Downloads
☐ Videos
☐ Desktop
```

### 2. Index files

Brain-Doc discovers files and extracts useful metadata.

```text
File
 ↓
Name
Path
Type
Size
Created Date
Modified Date
```

### 3. Process content

Depending on the file type:

```text
PDF  → Text
DOCX → Text
Image → OCR + Visual Features
<!-- Video → Metadata + Future multimodal processing -->
```

### 4. Create searchable representations

Relevant content can be converted into embeddings and stored in a local index.

### 5. User searches naturally

```text
"Find the certificate from my hackathon."
```

### 6. Brain-Doc retrieves results

```text
┌────────────────────────────────┐
│ 🖼 HackVSIT-Certificate.jpg    │
│ Pictures/Hackathon/            │
│                                │
│ Relevance: High                │
└────────────────────────────────┘
```

### 7. Open the original file

Brain-Doc references the original file instead of creating unnecessary copies.

---

# 🛠️ Development Roadmap

Brain-Doc is currently under active development.

## Phase 1 — Local Foundation

* [*] Windows desktop application
* [*] Electron integration
* [*] React frontend
* [ ] Local Node.js backend
* [*] Folder selection
* [*] File discovery
* [*] File metadata indexing
* [*] SQLite integration

## Phase 2 — Document Processing

* [ ] PDF text extraction
* [ ] DOCX text extraction
* [*] TXT processing
* [ ] Document chunking
* [ ] Local content indexing

## Phase 3 — Semantic Search

* [ ] Embedding generation
* [ ] Local vector storage
* [ ] Similarity search
* [ ] Natural-language file search
* [ ] Ranking and relevance

## Phase 4 — Image Understanding

* [ ] Image indexing
* [ ] OCR
* [ ] Image embeddings
* [ ] Visual search
* [ ] Image metadata search

## Phase 5 — AI Assistant

* [ ] Query understanding
* [ ] RAG pipeline
* [ ] LLM integration
* [ ] Context retrieval
* [ ] Natural-language answers

## Phase 6 — Multimodal Expansion

* [ ] Video indexing
* [ ] Audio transcription
* [ ] Video frame analysis
* [ ] Multimodal retrieval

## Phase 7 — Privacy & Production

* [ ] Local-first processing
* [ ] Permission management
* [ ] Secure local storage
* [ ] Optional cloud AI mode
* [ ] Data-transmission controls
* [ ] Performance optimization
* [ ] Error handling
* [ ] Logging

---

# 🔐 Privacy Architecture

Brain-Doc follows a **local-first philosophy**.

The intended architecture is:

```text
                 USER DEVICE

      Original Personal Files
                  │
                  ▼
           Local Processing
                  │
          ┌───────┴───────┐
          ▼               ▼
       Metadata       Embeddings
          │               │
          └───────┬───────┘
                  ▼
             Local Index
                  │
                  ▼
            Local Search
                  │
                  ▼
             AI Assistant
```

The system should avoid uploading the user's entire file collection to a central server.

If external AI services are enabled, Brain-Doc should minimize the information sent and provide transparent user controls.

---

# 🎯 Project Goals

Brain-Doc aims to provide:

* 🔎 Natural-language personal search
* 🧠 Semantic understanding of files
* 🖼️ Multimodal search
* 🔒 Privacy-focused local processing
* ⚡ Fast local retrieval
* 🤖 AI-powered assistance
* 📁 Support for multiple file types
* 🖥️ Native Windows experience

---

# 🚧 Current Status

**Status: Active Development**

Brain-Doc is currently being developed as a Windows-first personal AI search assistant.

The architecture and feature set are evolving as the local indexing, backend, AI processing, and search components are implemented.

Features marked as planned or future functionality should not be considered production-ready.

---

# 🤝 Contributing

Brain-Doc is currently being developed as a project and contributions may be opened in future stages.

If contribution guidelines are introduced, they will be documented here.

---

# 📌 Future Vision

The long-term goal is to make Brain-Doc feel like a **search engine for your personal digital life**.

Instead of asking:

> "Where did I save that file?"

you ask:

> **"Find it for me."**

Brain-Doc should understand **what you're looking for**, search your permitted personal data, and take you directly to the original file.

---

## 🧠 Brain-Doc

**Search your digital life. Naturally. Privately. Locally.**
>>>>>>> 84f0ee4a16f8173fbc1a68d0c6a1332302e16176

<<<<<<< HEAD
# BrainDoc 2.0

**A Windows-first, local-first personal file discovery assistant.** BrainDoc indexes only folders you explicitly add, then searches filenames and extracted passages with SQLite full-text search and optional local Ollama embeddings. A local assistant and document summaries are built on top of retrieved evidence.

> **Status:** The repository contains a working MVP implementation and automated synthetic-fixture tests. The production renderer and Electron bundles build in this environment. A Windows installer and live Ollama/OCR integrations still need target-machine verification; see [Known limitations](#known-limitations) and [docs/TESTING.md](docs/TESTING.md).

## What is implemented

- Electron desktop shell with a React, TypeScript, Vite renderer; context isolation, sandboxed renderer, disabled Node integration, a restrictive Content Security Policy, and an allowlisted, Zod-validated IPC boundary.
- Native folder selection. Only selected roots and their descendants are scanned. Symbolic links are skipped and resolved paths are rechecked before reading or opening files.
- Incremental discovery with streamed SHA-256 change detection, metadata updates, retry-through-reindex for failed files, unique-content rename recognition, deletion detection after complete scans, progress reporting, cancellation, and removal of index data without deleting originals.
- Local PDF, DOCX, TXT, and Markdown text extraction. PDF text retains page references; DOCX headings/paragraphs and Markdown headings are retained as section references. Long text is chunked with internal size and overlap defaults.
- SQLite persistence with migrations, foreign keys, WAL, FTS5 full-text retrieval, and embeddings stored as Float32 blobs in SQLite.
- Hybrid search using filename matches, FTS5 and optional cosine vector search, merged by reciprocal-rank fusion rather than comparing unrelated raw scores. If Ollama is missing, filename and keyword search continue to work.
- Ollama model discovery and local-only connection validation. Model selection is explicit, language/embedding operations are checked when a model is changed, and BrainDoc never pulls models.
- Evidence-grounded local Q&A and document summaries. Retrieved passages are passed to the configured local model; source filenames/page/section references are assembled by BrainDoc from the index, not invented by the model.
- Optional local Tesseract OCR for text in supported images. Scanned PDFs can use Tesseract plus Poppler (`pdftoppm`), capped at 40 rendered pages per PDF. OCR is off by default and optional dependencies do not prevent application startup.
- Functional Search, Indexed Files, Folders, Index Activity, Document Preview, AI Assistant, Settings, and Diagnostics views.
- Synthetic TXT, Markdown, DOCX, and PDF fixtures, plus automated tests for migrations, scanning, extraction, chunk references, hashing/change detection, FTS5, embeddings, hybrid ranking, folder removal, Ollama failures, IPC validation, and RAG source formatting.

## Local-first privacy model

BrainDoc has no hosted backend, account, telemetry, cloud database, update service, or remote AI fallback. The desktop renderer cannot access the filesystem directly. Filesystem work, SQLite access, model requests, and shell open/reveal actions run in Electron's main process behind narrow IPC methods.

- Original files stay in their current locations. BrainDoc stores metadata, extracted text, chunks, FTS records, processing state and embeddings in a local SQLite database.
- BrainDoc connects to Ollama only on `localhost`, `127.0.0.1`, or `::1`; redirects are rejected. Search queries and retrieved passages may be sent to this **local Ollama runtime** when semantic search or the assistant is used. They are not sent to a remote AI provider by BrainDoc.
- BrainDoc does not automatically download models or OCR engines. Installing dependencies, installing/updating Ollama, and downloading models are separate explicit user actions that may require an internet connection.
- Once the application dependencies and any desired local models are installed, the application runtime can operate without an internet connection. This has not been independently packet-captured or audited; do not treat it as a formal network-isolation guarantee.
- SQLite data is **not encrypted by BrainDoc**. Extracted text and embeddings may reveal sensitive information. Protect the Windows account and local disk, and do not place the database in a synced/shared folder unless that is intentional.
- The app does not scan until you add a folder. Removing a folder deletes that folder's BrainDoc records and derived text/vectors only. It does not delete source files.

## Architecture

```text
React renderer (Vite, TypeScript, Tailwind CSS)
              │ narrow contextBridge API
              ▼
      Electron preload + validated IPC
              │
              ▼
       Electron main process
        ├── Folder picker, safe open/reveal
        ├── File scanner + background index jobs
        ├── PDF/DOCX/TXT/Markdown extraction + optional OCR
        ├── Search orchestration + local RAG
        ├── Ollama loopback client
        └── SQLite (metadata, FTS5, chunks, Float32 vectors)
```

There is no local HTTP server. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data flow and schema details, and [docs/PRIVACY_AND_SECURITY.md](docs/PRIVACY_AND_SECURITY.md) for trust boundaries.

## Supported capabilities

| Type | Metadata and filename search | Extracted text / semantic search | Notes |
|---|---:|---:|---|
| PDF | Yes | Yes | Embedded text first; page references. Scanned-page OCR is optional (Tesseract + Poppler), up to 40 pages. |
| DOCX | Yes | Yes | Local paragraph/heading extraction; Word pagination is not reconstructed. |
| TXT | Yes | Yes | UTF-8 text extraction. |
| Markdown (`.md`, `.markdown`) | Yes | Yes | Heading names are stored as section references. |
| PNG/JPG/JPEG/WEBP/BMP/TIF/TIFF | Yes | Optional OCR | Image text is searchable only when OCR is enabled and Tesseract is installed. No visual semantic embeddings or image descriptions are implemented. |
| Other file types, including XLSX/PPTX, audio and video | Yes | No | Metadata-only in this release; no spreadsheet, presentation, transcription, video or visual understanding pipeline is claimed. |

Extraction is capped at **50 MiB per file**. Larger files keep metadata and are marked skipped. Files are hashed as streams. Processing is sequential per job to constrain concurrent work; large trees or slow local models will take time.

## Prerequisites

- Windows 10/11 (x64 is the configured installer target).
- Node.js 22.12+ and npm 10+ for development/builds (Electron 44 and its rebuild tooling require this baseline).
- Ollama is optional for filename/keyword search; install it separately for local embeddings, Q&A and summaries.
- Optional OCR: Tesseract on `PATH`; scanned-PDF OCR also needs Poppler's `pdftoppm` on `PATH`.
- A C++ build toolchain may be needed on Windows if npm cannot obtain a compatible prebuilt `better-sqlite3` binary. The Electron rebuild runs during installation and before `npm run dev`/`npm start`.

## Windows setup and commands

Run these from **PowerShell** in the project directory:

```powershell
# Install JavaScript dependencies and rebuild the native SQLite module for Electron.
npm install

# Run the desktop app with Vite hot reload.
npm run dev

# Type-check all core, Electron, renderer, and test TypeScript.
npm run typecheck

# Run synthetic unit/integration tests. The pretest step rebuilds SQLite for host Node.
npm test

# Static lint.
npm run lint

# Build Electron main/preload and the production renderer.
npm run build

# Run the built desktop app (the prestart step rebuilds SQLite for Electron).
npm start

# Build a Windows x64 NSIS installer. Run this on Windows for the supported target.
npm run dist:win
```

`npm run dist:win` writes the installer under `release/`. `npm run build` only creates production bundles under `out/`; it does not create an installer. `npm run dist:dir` creates an unpacked build for the current host platform and is useful for packaging checks.

The `postinstall` step rebuilds `better-sqlite3` against the selected Electron version. `npm test` then rebuilds it for host Node so Vitest can load the native module. `npm run dev` and `npm start` rebuild it for Electron again. Do not launch Electron with a native module built for a different ABI.

## Connect BrainDoc to Ollama

1. Install Ollama for Windows from its official distribution and start it. BrainDoc does not install or control the Ollama runtime.
2. Pull models yourself in PowerShell or a terminal, only if desired. For example:

   ```powershell
   ollama pull qwen2.5:3b
   ollama pull nomic-embed-text
   ollama list
   ```

   These names are examples, not assumptions or bundled dependencies. Choose models compatible with your machine. The chat model must support local chat/generation; the embedding model must support Ollama's embedding API. Model names/availability can change.
3. Open **Settings → Refresh models**. Select an installed language model and, separately, an installed embedding model. Saving a newly selected model makes a local compatibility request; no model is pulled.
4. Adding a new folder starts keyword indexing without requiring Ollama. Semantic retrieval begins after embeddings are generated. If you change the embedding model, BrainDoc clears old vectors, marks chunks pending and asks you to run **Index activity → Rebuild vectors**.
5. If Ollama is unavailable, filename and FTS5 keyword search remain usable. BrainDoc never falls back to a hosted model.

Default endpoint: `http://127.0.0.1:11434`. The settings validator rejects remote hosts. Confirm diagnostics show an installed model and a reachable endpoint.

## Optional OCR setup

Install Tesseract (English language data is currently requested) and add its executable to `PATH`. For scanned PDFs, also install Poppler and expose `pdftoppm` on `PATH`. Restart BrainDoc after changing `PATH`, enable **Settings → Enable OCR during indexing**, then reindex the relevant folder. OCR runs locally and temporary rendered PDF images are removed after processing. Changing the OCR toggle marks existing images/PDFs for refresh; reindex those folders to apply the change. Turning OCR off does not retroactively erase text already stored in the index. If Tesseract/Poppler is absent, startup and ordinary indexing still work; BrainDoc reports the dependency limitation rather than pretending OCR succeeded.

## Local data location and removal

The database is stored under Electron's `userData` directory, in `data/braindoc.sqlite`. On Windows this is typically beneath `%APPDATA%\BrainDoc\data\`; check **Diagnostics** for the exact path on your computer. SQLite may also create `-wal` and `-shm` files while running.

- Remove an individual folder through **Folders → Remove index**. This deletes its metadata, extracted text, FTS rows and vectors from BrainDoc only.
- To reset the entire local index, quit BrainDoc first, then use **Diagnostics** to find the data directory and remove the `data` directory. This permanently deletes BrainDoc's local index, not originals.
- For a manual backup, close BrainDoc cleanly and copy the database after shutdown. Do not copy only the main `.sqlite` file while the app is running; WAL data may still be active.

## Troubleshooting

- **Ollama not detected:** start the Ollama app/service, confirm `ollama list` works, and check the configured loopback endpoint. No remote endpoint is accepted.
- **Model missing or incompatible:** install it separately, refresh the model list, and select the exact installed name. Embedding and chat models serve different operations.
- **Semantic results are empty/pending:** confirm an embedding model is selected, inspect Index activity, and run Rebuild vectors after resolving the model issue.
- **OCR unavailable:** install Tesseract; scanned PDFs also need Poppler. Restart BrainDoc so the PATH check is refreshed, enable OCR, then reindex.
- **A file shows Failed/Skipped:** inspect its status in Indexed files. Common causes are permissions, malformed content, a changing/locked file, unsupported format, or the 50 MiB extraction limit. Reindexing retries failed items.
- **Native SQLite ABI error:** run `npm install`; the project lifecycle scripts rebuild for Electron. Use `npm test` for host-Node tests and `npm run dev`/`npm start` for Electron.
- **Folder scan did not remove missing items:** BrainDoc intentionally retains existing records when a directory scan is incomplete, to avoid deleting valid index data after a permission or removable-drive error. Reconnect/fix access and reindex.

## Known limitations

- Indexing supports cancellation and reindex/retry, but pause/resume is not implemented.
- The Windows installer, native dialogs, File Explorer reveal behavior and local model interactions have not been executed on a Windows target in this environment.
- A live Ollama server and optional OCR binaries were not available for integration testing here. Automated tests use mocked local-model responses and synthetic files.
- Vector similarity uses a lazy SQLite row iteration and JavaScript cosine calculation. It persists vectors without loading the full index into memory, but each semantic query is linear in the number of embedded chunks. No corpus-size or latency benchmark has been measured.
- SQLite content and embeddings are not encrypted. There is no app lock or per-user encryption layer.
- The local model can still produce an inaccurate answer or be influenced by malicious text in documents despite untrusted-context instructions. BrainDoc displays retrieved evidence separately; verify important claims in the original.
- No image descriptions, visual embeddings, spreadsheet/presentation extraction, audio transcription, video processing, OCR language selection, cloud sync, automatic updates or app-managed model downloads are implemented.
- Windows long-path behavior, removable media, extreme file counts and very large corpora need target-machine verification.

See [docs/ROADMAP.md](docs/ROADMAP.md) for the remaining work and [docs/TESTING.md](docs/TESTING.md) for checks run in development.
=======