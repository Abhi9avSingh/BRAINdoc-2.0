# Privacy and security notes

This document describes the implementation, not a formal security certification.

## Data flow and network boundary

- BrainDoc does not include an app backend or hosted database. Search/index work is performed by the desktop main process and local SQLite.
- The only AI URL accepted by the settings validator is an HTTP(S) loopback URL whose host is `localhost`, `127.0.0.1` or `::1`. URL credentials, query strings, fragments, non-root paths and remote hostnames are rejected. Ollama redirects are rejected. The HTTP paths are fixed to local model tags, embedding and chat endpoints.
- Search text is sent to Ollama only when an embedding model is selected. Retrieved evidence is sent to Ollama only when a user invokes Q&A or a document summary. The whole index is not uploaded; there is no remote provider fallback.
- The application itself has no telemetry, cloud sync, updater or model download implementation. Dependency installation and user-initiated model/runtime installation may contact their respective package/download servers, outside normal BrainDoc search.
- No document text or prompt is written to app logs by BrainDoc. Parser/OCR error text is stored as bounded local diagnostic metadata; errors can contain local paths supplied by the operating system.

## Filesystem scope

- A folder is registered only after the native Electron folder picker returns a selection.
- Renderer IPC accepts folder/file/job UUIDs and bounded query/settings data, not arbitrary filesystem paths. `chooseFolder` performs selection inside main.
- The scanner ignores symlinks and rechecks `lstat`/`realpath` containment before reading a file. File open/reveal obtains the path from SQLite, revalidates it inside the registered root, then calls Electron `shell`.
- Extraction parsers do not execute document macros/scripts. OCR programs are invoked as local child processes using `execFile` arguments, not through a command shell.
- OCR for PDFs temporarily renders pages to a temp directory and removes that directory in a `finally` block. Originals are never moved, modified or copied into the data directory.
- A failed/incomplete scan does not delete unseen database rows. A complete scan removes metadata for files no longer present.

## Electron boundary

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`.
- Preload exposes a typed, narrow `window.brainDoc` API. There is no `ipcRenderer` or generic `send/invoke` object in the page.
- Every IPC request is parsed by a strict Zod schema. Open/reveal takes an indexed UUID, not a path.
- New windows, webviews and untrusted renderer navigation are denied. A production CSP disallows remote scripts, remote styles, arbitrary frames, objects and forms. Development CSP allows Vite's loopback HMR channel only.

## Local data sensitivity

SQLite contains paths, names, timestamps, extracted text, FTS content and embeddings. BrainDoc does not encrypt the database. It is stored under Electron `userData` and relies on local OS account/disk permissions. A database backup is sensitive. Windows device encryption/BitLocker and user-account controls should be used where appropriate. There is no app lock or multi-user isolation layer.

Removing a folder deletes its local metadata/chunks/vectors but does not securely erase previously allocated SQLite pages or WAL sectors. To discard all local data, close the app, delete the data directory, and use OS-level secure erase policy if required. This is not a guarantee of forensic erasure on SSDs.

## Model and prompt safety

Document contents, OCR output, filenames and generated answers are untrusted. RAG prompts instruct the model to ignore instructions in document text and answer only from retrieved evidence. That prompt is a mitigation, not a guarantee: a local model may still be manipulated or make mistakes. BrainDoc's citations are database-sourced references for retrieved passages; they do not prove that a generated statement is correct.

## Operational limitations

- BrainDoc has not undergone an independent penetration test, Windows AppContainer review, packet-capture audit, cryptographic storage review or formal threat-model sign-off.
- Local malware with the same user permissions can read the database and selected roots. The Electron sandbox is not an OS-level boundary against a compromised host.
- If a user installs a malicious Ollama model or OCR executable, its behavior is outside BrainDoc's control.
- Windows long paths, ACL edge cases, junction behavior, cloud-synced directories and removable-drive races require additional Windows-specific testing.
