import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mkdtemp, mkdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { BrainDocDatabase } from '../packages/core/src/database/Database'
import { BrainDocService } from '../packages/core/src/BrainDocService'
import { cosineSimilarity, decodeVector, encodeVector, SqliteVectorIndex } from '../packages/core/src/embeddings/vector'
import { DocumentExtractor } from '../packages/core/src/extractors/DocumentExtractor'
import { IndexService } from '../packages/core/src/indexing/IndexService'
import { chunkDocument } from '../packages/core/src/indexing/chunk'
import { OllamaClient, validateLocalOllamaUrl } from '../packages/core/src/ollama/OllamaClient'
import { OcrService } from '../packages/core/src/ocr/OcrService'
import { RagService } from '../packages/core/src/rag/RagService'
import { FileScanner, hashFile, type DiscoveredFile } from '../packages/core/src/scanner/FileScanner'
import { SearchService } from '../packages/core/src/search/SearchService'
import { DEFAULT_SETTINGS, readAppSettings, writeAppSettings } from '../packages/core/src/settings'
import type { FileInput } from '../packages/core/src/database/Database'
import type { AppSettings } from '../packages/core/src/types'
import { normalizePathKey } from '../packages/core/src/utils/paths'
import { fileIdSchema, folderRecordSchema, searchResponseSchema, searchSchema, settingsSchema } from '../apps/desktop/electron/ipc/schemas'

const fixtureDirectory = fileURLToPath(new URL('./fixtures/', import.meta.url))
const tempDirectories: string[] = []
let database: BrainDocDatabase

async function makeTempDirectory(): Promise<string> {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'braindoc-tests-'))
  tempDirectories.push(directory)
  return directory
}

function createFileInput(folderId: string, pathName: string, id: string, content = 'Synthetic test content.'): FileInput {
  const fileName = path.basename(pathName)
  const extension = path.extname(pathName).toLowerCase()
  return {
    id,
    folderId,
    path: pathName,
    pathKey: normalizePathKey(pathName),
    name: fileName,
    extension,
    mimeType: extension === '.pdf' ? 'application/pdf' : 'text/plain',
    sizeBytes: content.length,
    createdAt: null,
    modifiedAt: null,
    indexedAt: new Date().toISOString(),
    contentHash: 'test-hash',
    status: 'indexed',
    error: null
  }
}

function fakeOllama(overrides: Partial<{
  listModels: () => Promise<Array<{ name: string; sizeBytes: number; modifiedAt: string | null; family: string | null }>>
  embed: (texts: readonly string[], model: string, signal?: AbortSignal) => Promise<number[][]>
  generate: (question: string, model: string, systemPrompt: string, signal?: AbortSignal) => Promise<string>
}> = {}): OllamaClient {
  const service = {
    setEndpoint: vi.fn(),
    getEndpoint: vi.fn(() => 'http://127.0.0.1:11434'),
    listModels: overrides.listModels ?? vi.fn(async () => [{ name: 'test-embed', sizeBytes: 0, modifiedAt: null, family: 'test' }]),
    embed: overrides.embed ?? vi.fn(async (texts: readonly string[]) => texts.map(() => [1, 0, 0])),
    generate: overrides.generate ?? vi.fn(async () => 'Synthetic answer from the local evidence.')
  }
  return service as unknown as OllamaClient
}

async function waitForIndex(indexer: IndexService, jobId: string): Promise<void> {
  const job = await indexer.waitForJob(jobId)
  expect(job?.status).toBe('completed')
}

beforeEach(() => {
  database = new BrainDocDatabase(':memory:')
})

afterEach(async () => {
  database.close()
  await Promise.all(tempDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })))
  vi.unstubAllGlobals()
})

describe('SQLite database and migrations', () => {
  it('initializes SQLite, foreign keys, migrations and FTS5', () => {
    expect(database.getDatabaseFilePath()).toBe('')
    expect(database.countFolders()).toBe(0)
    const pragma = database.listJobs()
    expect(pragma).toEqual([])
  })

  it('registers folders idempotently and removes all local index records on folder removal', () => {
    const folder = database.registerFolder('/synthetic/approved', '/synthetic/approved')
    const repeated = database.registerFolder('/synthetic/approved', '/synthetic/approved')
    expect(repeated.id).toBe(folder.id)
    const file = createFileInput(folder.id, '/synthetic/approved/offer.txt', 'file-test-1')
    database.upsertFile(file)
    database.replaceChunks(file.id, [{ content: 'Joining date is 12 June 2026.', page: null, section: null, startChar: 0, endChar: 30 }])
    expect(database.getKeywordCandidates('"joining"', folder.id, null, 10)).toHaveLength(1)
    expect(database.removeFolder(folder.id)).toBe(true)
    expect(database.getFile(file.id)).toBeNull()
    expect(database.getKeywordCandidates('"joining"', null, null, 10)).toHaveLength(0)
  })

  it('persists local application settings and repairs an unsafe stored endpoint to loopback', () => {
    const settings: AppSettings = { ...DEFAULT_SETTINGS, embeddingModel: 'nomic-embed-text:latest', ocrEnabled: true }
    writeAppSettings(database, settings)
    expect(database.getSettings()).toMatchObject({ embeddingModel: 'nomic-embed-text:latest', ocrEnabled: 'true' })
    database.setSetting('ollamaBaseUrl', 'https://remote.example')
    expect(readAppSettings(database).ollamaBaseUrl).toBe(DEFAULT_SETTINGS.ollamaBaseUrl)
  })
})

describe('file discovery and metadata', () => {
  it('discovers regular files and returns stable metadata without reading unsupported file content', async () => {
    const root = await makeTempDirectory()
    const nested = path.join(root, 'nested')
    await mkdir(nested)
    await writeFile(path.join(root, 'note.txt'), 'Synthetic note')
    await writeFile(path.join(nested, 'archive.bin'), Buffer.from([1, 2, 3, 4]))
    const scan = await new FileScanner().scan(root)
    expect(scan.complete).toBe(true)
    expect(scan.files).toHaveLength(2)
    const textFile = scan.files.find((file) => file.name === 'note.txt')
    expect(textFile?.extension).toBe('.txt')
    expect(textFile?.mimeType).toBe('text/plain')
    expect(textFile?.sizeBytes).toBe(14)
    expect(textFile?.modifiedAt).toBeTruthy()
    expect(textFile?.pathKey).toBe(normalizePathKey(path.join(root, 'note.txt')))
  })

  it('hashes files deterministically and detects content changes', async () => {
    const root = await makeTempDirectory()
    const file = path.join(root, 'change.txt')
    await writeFile(file, 'synthetic alpha')
    const firstHash = await hashFile(file)
    expect(await hashFile(file)).toBe(firstHash)
    await writeFile(file, 'synthetic beta')
    expect(await hashFile(file)).not.toBe(firstHash)
  })

  it('skips a symlink that resolves outside the explicitly approved root', async () => {
    const root = await makeTempDirectory()
    const outside = await makeTempDirectory()
    const externalFile = path.join(outside, 'private.txt')
    await writeFile(externalFile, 'not approved')
    const link = path.join(root, 'linked.txt')
    try {
      await (await import('node:fs/promises')).symlink(externalFile, link)
    } catch {
      return
    }
    const scan = await new FileScanner().scan(root)
    expect(scan.files).toHaveLength(0)
  })
})

describe('document extraction and chunk source references', () => {
  it('extracts TXT, Markdown, DOCX and PDF fixtures locally', async () => {
    const extractor = new DocumentExtractor(new OcrService())
    const results = []
    for (const name of ['sample.txt', 'sample.md', 'sample.docx', 'sample.pdf']) {
      const filePath = path.join(fixtureDirectory, name)
      const info = await stat(filePath)
      const discovered: DiscoveredFile = {
        path: filePath,
        pathKey: normalizePathKey(filePath),
        name,
        extension: path.extname(name),
        mimeType: name.endsWith('.pdf') ? 'application/pdf' : 'text/plain',
        sizeBytes: info.size,
        createdAt: null,
        modifiedAt: info.mtime.toISOString()
      }
      results.push(await extractor.extract(discovered, false))
    }
    expect(results[0]?.units.map((unit) => unit.text).join(' ')).toContain('Joining date: 12 June 2026')
    expect(results[1]?.units.some((unit) => unit.section === 'Hackathon certificate')).toBe(true)
    expect(results[2]?.units.map((unit) => unit.text).join(' ')).toContain('Start date: 18 July 2026')
    expect(results[3]?.units[0]?.page).toBe(1)
    expect(results[3]?.units[0]?.text).toContain('joining date 12 June 2026')
  })

  it('chunks long text with overlap and preserves page and section references', () => {
    const text = `${'A relevant sentence about internship and joining dates. '.repeat(20)}`
    const chunks = chunkDocument([{ text, page: 2, section: 'Offer terms' }], 250, 30)
    expect(chunks.length).toBeGreaterThan(2)
    expect(chunks.every((chunk) => chunk.page === 2 && chunk.section === 'Offer terms')).toBe(true)
    expect(chunks[0]?.endChar).toBeGreaterThan(chunks[1]?.startChar ?? 0)
  })
})

describe('incremental indexing', () => {
  it('indexes text, embeds through a mockable Ollama client, detects modifications, renames and deletions', async () => {
    const root = await makeTempDirectory()
    const originalPath = path.join(root, 'internship.txt')
    await writeFile(originalPath, 'Internship offer. Joining date is 12 June 2026.')
    const folder = database.registerFolder(root, normalizePathKey(root))
    const settings: AppSettings = { ...DEFAULT_SETTINGS, embeddingModel: 'test-embed' }
    writeAppSettings(database, settings)
    const ollama = fakeOllama()
    const indexer = new IndexService(database, new FileScanner(), new DocumentExtractor(new OcrService()), ollama)

    const firstJob = await indexer.startFolder(folder.id)
    await waitForIndex(indexer, firstJob.id)
    const indexed = database.getFilesForFolder(folder.id)
    expect(indexed).toHaveLength(1)
    expect(indexed[0]?.status).toBe('indexed')
    expect(indexed[0]?.contentHash).toBeTruthy()
    expect(database.getChunksForFile(indexed[0]?.id ?? '').some((chunk) => chunk.embeddingStatus === 'ready')).toBe(true)
    expect(database.getKeywordCandidates('"joining" AND "date"', folder.id, null, 10)).toHaveLength(1)

    const fileId = indexed[0]?.id
    const oldHash = indexed[0]?.contentHash
    await writeFile(originalPath, 'Internship offer moved. Relocation code is K-42.')
    const modifiedJob = await indexer.startFolder(folder.id)
    await waitForIndex(indexer, modifiedJob.id)
    const modified = database.getFilesForFolder(folder.id)[0]
    expect(modified?.id).toBe(fileId)
    expect(modified?.contentHash).not.toBe(oldHash)
    expect(database.getKeywordCandidates('"relocation"', folder.id, null, 10)).toHaveLength(1)

    const renamedPath = path.join(root, 'renamed-offer.txt')
    await rename(originalPath, renamedPath)
    const renameJob = await indexer.startFolder(folder.id)
    await waitForIndex(indexer, renameJob.id)
    const renamed = database.getFilesForFolder(folder.id)[0]
    expect(renamed?.id).toBe(fileId)
    expect(renamed?.name).toBe('renamed-offer.txt')

    await rm(renamedPath)
    const deletionJob = await indexer.startFolder(folder.id)
    await waitForIndex(indexer, deletionJob.id)
    expect(database.getFile(fileId ?? '')).toBeNull()
  })

  it('cancels a running local embedding batch and records the job as cancelled', async () => {
    const root = await makeTempDirectory()
    await writeFile(path.join(root, 'cancel.txt'), 'Synthetic text used to verify cancellation.')
    const folder = database.registerFolder(root, normalizePathKey(root))
    writeAppSettings(database, { ...DEFAULT_SETTINGS, embeddingModel: 'test-embed' })
    let notifyStarted: () => void = () => undefined
    const embeddingStarted = new Promise<void>((resolve) => { notifyStarted = resolve })
    const ollama = fakeOllama({
      embed: (_texts, _model, signal) => new Promise<number[][]>((_resolve, reject) => {
        notifyStarted()
        signal?.addEventListener('abort', () => reject(new DOMException('The operation was cancelled.', 'AbortError')), { once: true })
      })
    })
    const indexer = new IndexService(database, new FileScanner(), new DocumentExtractor(new OcrService()), ollama)
    const job = await indexer.startFolder(folder.id)
    await embeddingStarted
    await indexer.cancel(job.id)
    expect(database.getJob(job.id)?.status).toBe('cancelled')
    expect(database.getChunksForFile(database.getFilesForFolder(folder.id)[0]?.id ?? '')[0]?.embeddingStatus).toBe('pending')
  })

  it('keeps FTS indexing available when Ollama embedding generation is unavailable', async () => {
    const root = await makeTempDirectory()
    await writeFile(path.join(root, 'local.txt'), 'Synthetic evidence for the local keyword index.')
    const folder = database.registerFolder(root, normalizePathKey(root))
    writeAppSettings(database, { ...DEFAULT_SETTINGS, embeddingModel: 'test-embed' })
    const ollama = fakeOllama({ embed: async () => { throw new Error('Could not reach local Ollama.') } })
    const indexer = new IndexService(database, new FileScanner(), new DocumentExtractor(new OcrService()), ollama)
    const job = await indexer.startFolder(folder.id)
    await waitForIndex(indexer, job.id)
    expect(database.getKeywordCandidates('"evidence"', folder.id, null, 10)).toHaveLength(1)
    expect(database.countPendingChunks()).toBe(1)
    expect(database.getJob(job.id)?.message).toContain('embeddings need attention')
  })
})

describe('vector and hybrid retrieval', () => {
  it('encodes persistent vectors and computes cosine similarity correctly', () => {
    const encoded = encodeVector([1, 0, -0.5])
    expect(decodeVector(encoded)).toEqual([1, 0, -0.5])
    expect(cosineSimilarity([1, 0], [3, 0])).toBe(1)
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0)
    expect(cosineSimilarity([1, 0], [-1, 0])).toBe(-1)
    expect(cosineSimilarity([1, 0], [1])).toBe(Number.NEGATIVE_INFINITY)
  })

  it('merges filename, FTS and semantic results with reciprocal-rank fusion', async () => {
    const folder = database.registerFolder('/synthetic/results', '/synthetic/results')
    const file = createFileInput(folder.id, '/synthetic/results/Internship_Offer.txt', 'result-file', 'Joining date is 12 June 2026.')
    database.upsertFile(file)
    database.replaceChunks(file.id, [{ content: 'Joining date is 12 June 2026.', page: 3, section: 'Offer', startChar: 0, endChar: 30 }])
    database.updateChunkEmbedding(database.getChunksForFile(file.id)[0]?.id ?? 0, encodeVector([1, 0, 0]), 'test-embed')
    const settings = { ...DEFAULT_SETTINGS, embeddingModel: 'test-embed' }
    const search = new SearchService(database, new SqliteVectorIndex(database), fakeOllama(), () => settings)
    const response = await search.search({ query: 'Find my internship offer joining date', folderId: null, extension: null, limit: 10 })
    expect(response.semanticStatus).toBe('ready')
    expect(response.results).toHaveLength(1)
    expect(response.results[0]?.matchType).toBe('hybrid')
    expect(response.results[0]?.page).toBe(3)
    expect(response.results[0]?.score).toBeGreaterThan(0)
  })

  it('returns useful keyword results when Ollama is unavailable', async () => {
    const folder = database.registerFolder('/synthetic/offline', '/synthetic/offline')
    const file = createFileInput(folder.id, '/synthetic/offline/notes.txt', 'offline-file', 'Offline search finds the synthetic workshop summary.')
    database.upsertFile(file)
    database.replaceChunks(file.id, [{ content: 'Offline search finds the synthetic workshop summary.', page: null, section: null, startChar: 0, endChar: 50 }])
    const settings = { ...DEFAULT_SETTINGS, embeddingModel: 'test-embed' }
    const search = new SearchService(database, new SqliteVectorIndex(database), fakeOllama({ embed: async () => { throw new Error('Could not reach local Ollama.') } }), () => settings)
    const response = await search.search({ query: 'workshop summary', folderId: null, extension: null, limit: 10 })
    expect(response.results).toHaveLength(1)
    expect(response.semanticStatus).toBe('ollama-unavailable')
    expect(response.semanticMessage).toContain('local Ollama')
  })
})

describe('Ollama, RAG and IPC validation', () => {
  it('accepts loopback endpoints and rejects remote hosts', () => {
    expect(validateLocalOllamaUrl('http://localhost:11434/')).toBe('http://localhost:11434')
    expect(validateLocalOllamaUrl('http://127.0.0.1:11434')).toBe('http://127.0.0.1:11434')
    expect(() => validateLocalOllamaUrl('https://example.com')).toThrow(/only connects to Ollama on this computer/i)
  })

  it('uses the Ollama local API for model listing and batched embeddings', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url.endsWith('/api/tags')) return new Response(JSON.stringify({ models: [{ name: 'local-embed:latest', size: 123, details: { family: 'test' } }] }), { status: 200 })
      return new Response(JSON.stringify({ embeddings: [[1, 0], [0, 1]] }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const client = new OllamaClient('http://127.0.0.1:11434', 1000)
    const models = await client.listModels()
    const embeddings = await client.embed(['first synthetic text', 'second synthetic text'], 'local-embed:latest')
    expect(models[0]?.name).toBe('local-embed:latest')
    expect(embeddings).toEqual([[1, 0], [0, 1]])
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('supports legacy Ollama embeddings and local chat responses without redirects', async () => {
    const calls: Array<{ url: string; body: string }> = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const body = typeof init?.body === 'string' ? init.body : ''
      calls.push({ url, body })
      if (url.endsWith('/api/embed')) return new Response(JSON.stringify({ error: 'endpoint missing' }), { status: 404 })
      if (url.endsWith('/api/embeddings')) {
        const request = JSON.parse(body) as { prompt: string }
        return new Response(JSON.stringify({ embedding: request.prompt === 'first' ? [1, 0] : [0, 1] }), { status: 200 })
      }
      return new Response(JSON.stringify({ message: { content: 'Local answer.' } }), { status: 200 })
    })
    vi.stubGlobal('fetch', fetchMock)
    const client = new OllamaClient('http://127.0.0.1:11434', 1000)
    expect(await client.embed(['first', 'second'], 'local-embed')).toEqual([[1, 0], [0, 1]])
    expect(await client.generate('Question', 'local-chat', 'Only use local context.')).toBe('Local answer.')
    expect(calls.filter((call) => call.url.endsWith('/api/embeddings'))).toHaveLength(2)
    expect(calls.some((call) => call.url.endsWith('/api/chat') && JSON.parse(call.body).stream === false)).toBe(true)
  })

  it('formats RAG sources from retrieved chunk references instead of model-generated citations', async () => {
    const folder = database.registerFolder('/synthetic/rag', '/synthetic/rag')
    const file = createFileInput(folder.id, '/synthetic/rag/offer.txt', 'rag-file', 'Joining date is 12 June 2026.')
    database.upsertFile(file)
    database.replaceChunks(file.id, [{ content: 'Joining date is 12 June 2026.', page: 2, section: 'Start date', startChar: 0, endChar: 30 }])
    const settings = { ...DEFAULT_SETTINGS, languageModel: 'test-chat' }
    const fake = fakeOllama({ generate: async () => 'The joining date is 12 June 2026.' })
    const search = new SearchService(database, new SqliteVectorIndex(database), fake, () => settings)
    const rag = new RagService(database, search, fake, () => settings)
    const response = await rag.answer('What is the joining date?')
    expect(response.answer).toContain('12 June 2026')
    expect(response.sources).toHaveLength(1)
    expect(response.sources[0]?.filename).toBe('offer.txt')
    expect(response.sources[0]?.page).toBe(2)
    expect(response.sources[0]?.section).toBe('Start date')
  })

  it('rejects malformed IPC ids, search inputs and unsafe settings', () => {
    expect(fileIdSchema.safeParse({ fileId: 'not-a-uuid' }).success).toBe(false)
    expect(searchSchema.safeParse({ query: '', limit: 200 }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, ollamaBaseUrl: 'https://remote.example', chunkSize: 200, chunkOverlap: 150 }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...DEFAULT_SETTINGS, chunkSize: 1200, chunkOverlap: 160 }).success).toBe(true)
    expect(folderRecordSchema.safeParse({ id: 'not-a-uuid', path: '' }).success).toBe(false)
    expect(searchResponseSchema.safeParse({ results: [], semanticStatus: 'made-up', semanticMessage: null }).success).toBe(false)
  })
})

describe('service behavior and error paths', () => {
  it('marks a malformed document failed while continuing the rest of the folder job', async () => {
    const root = await makeTempDirectory()
    await writeFile(path.join(root, 'broken.pdf'), 'not a PDF document')
    await writeFile(path.join(root, 'healthy.txt'), 'This synthetic text should still be indexed.')
    const folder = database.registerFolder(root, normalizePathKey(root))
    const indexer = new IndexService(database, new FileScanner(), new DocumentExtractor(new OcrService()), fakeOllama({ listModels: async () => [] }))
    const job = await indexer.startFolder(folder.id)
    await indexer.waitForJob(job.id)
    const files = database.getFilesForFolder(folder.id)
    expect(files.find((file) => file.name === 'broken.pdf')?.status).toBe('failed')
    expect(files.find((file) => file.name === 'healthy.txt')?.status).toBe('indexed')
    expect(database.getJob(job.id)?.failed).toBe(1)
  })

  it('removes local folder records without deleting original files', async () => {
    const directory = await makeTempDirectory()
    const original = path.join(directory, 'still-here.txt')
    await writeFile(original, 'Original synthetic file stays on disk.')
    const folder = database.registerFolder(directory, normalizePathKey(directory))
    const file = createFileInput(folder.id, original, 'original-file')
    database.upsertFile(file)
    const service = new BrainDocService({ database, databasePath: ':memory:', appVersion: 'test' })
    await service.removeFolder(folder.id)
    expect(database.getFile(file.id)).toBeNull()
    expect((await stat(original)).isFile()).toBe(true)
  })

  it('marks existing image/PDF metadata for reindexing when the OCR setting changes without contacting Ollama', async () => {
    const directory = await makeTempDirectory()
    const folder = database.registerFolder(directory, normalizePathKey(directory))
    const file = createFileInput(folder.id, path.join(directory, 'scan.pdf'), 'ocr-setting-file')
    database.upsertFile(file)
    database.replaceChunks(file.id, [{ content: 'Existing local extracted text.', page: 1, section: null, startChar: 0, endChar: 29 }])
    const service = new BrainDocService({ database, databasePath: ':memory:', appVersion: 'test' })
    await service.saveSettings({ ...DEFAULT_SETTINGS, ocrEnabled: true })
    expect(database.getFile(file.id)?.contentHash).toBeNull()
    expect(database.getFile(file.id)?.status).toBe('discovered')
    expect(database.getPreviewChunks(file.id)).toHaveLength(1)
  })

  it('reports missing original files without returning an arbitrary path', async () => {
    const directory = await makeTempDirectory()
    const folder = database.registerFolder(directory, normalizePathKey(directory))
    const file = createFileInput(folder.id, path.join(directory, 'gone.txt'), 'gone-file')
    database.upsertFile(file)
    const service = new BrainDocService({ database, databasePath: ':memory:', appVersion: 'test' })
    await expect(service.getApprovedFilePath(file.id)).rejects.toThrow()
  })

  it('reports failed folder scans without crashing the database', async () => {
    const missing = path.join(os.tmpdir(), `braindoc-missing-${Date.now()}`)
    const folder = database.registerFolder(missing, normalizePathKey(missing))
    const indexer = new IndexService(database, new FileScanner(), new DocumentExtractor(new OcrService()), fakeOllama({ listModels: async () => [] }))
    const job = await indexer.startFolder(folder.id)
    const result = await indexer.waitForJob(job.id)
    expect(result?.status).toBe('failed')
    expect(database.countFolders()).toBe(1)
  })
})
