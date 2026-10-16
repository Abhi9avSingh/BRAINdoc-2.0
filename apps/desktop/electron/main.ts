
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { join, extname, basename } from 'node:path'
import { promises as fs } from 'node:fs'
import Database from 'better-sqlite3'

let mainWindow: BrowserWindow | null = null
let db: Database.Database

const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.markdown', '.json', '.js', '.ts',
  '.tsx', '.jsx', '.html', '.css', '.csv', '.log',
  '.yaml', '.yml'
])

function initDatabase() {
  const dbPath = join(app.getPath('userData'), 'braindoc.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')

  db.exec(`
    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      extension TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      modified_at TEXT NOT NULL,
      indexed_at TEXT NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS indexed_folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL UNIQUE,
      added_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending'
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 800,
    minHeight: 600,
    backgroundColor: '#100d2d',
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void mainWindow.loadFile(
      join(__dirname, '../renderer/index.html')
    )
  }
}

async function walkAndIndex(root: string) {
  let indexed = 0
  let skipped = 0

  const upsert = db.prepare(`
    INSERT INTO documents (
      path, name, extension, content, modified_at, indexed_at
    )
    VALUES (
      @path, @name, @extension, @content, @modified_at, @indexed_at
    )
    ON CONFLICT(path) DO UPDATE SET
      name = excluded.name,
      extension = excluded.extension,
      content = excluded.content,
      modified_at = excluded.modified_at,
      indexed_at = excluded.indexed_at
  `)

  async function walk(dir: string, depth = 0): Promise<void> {
    if (depth > 12) return

    let entries

    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }

    for (const entry of entries) {
      if (
        entry.name.startsWith('.') ||
        ['node_modules', '.git', 'dist', 'build'].includes(entry.name)
      ) {
        continue
      }

      const fullPath = join(dir, entry.name)

      if (entry.isDirectory()) {
        await walk(fullPath, depth + 1)
        continue
      }

      const ext = extname(entry.name).toLowerCase()

      if (!TEXT_EXTENSIONS.has(ext)) {
        skipped++
        continue
      }

      try {
        const stat = await fs.stat(fullPath)

        if (stat.size > 2 * 1024 * 1024) {
          skipped++
          continue
        }

        const content = await fs.readFile(fullPath, 'utf8')

        upsert.run({
          path: fullPath,
          name: basename(fullPath),
          extension: ext,
          content: content.slice(0, 500_000),
          modified_at: stat.mtime.toISOString(),
          indexed_at: new Date().toISOString()
        })

        indexed++
      } catch {
        skipped++
      }
    }
  }

  await walk(root)

  const result = db
    .prepare('SELECT COUNT(*) AS count FROM documents')
    .get() as { count: number }

  return {
    indexed,
    skipped,
    total: Number(result.count)
  }
}

app.whenReady().then(() => {
  initDatabase()

  ipcMain.handle('app:info', () => ({
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform
  }))

  // Read onboarding status from SQLite.
  ipcMain.handle('onboarding:status', () => {
    const row = db
      .prepare(
        'SELECT value FROM app_settings WHERE key = ?'
      )
      .get('onboarding_completed') as
        | { value: string }
        | undefined

    return {
      completed: row?.value === 'true'
    }
  })

  // Select a folder, index it, and persist onboarding completion.
  ipcMain.handle('folder:choose-and-index', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Choose a folder for BrainDoc',
      properties: ['openDirectory']
    })

    if (result.canceled || !result.filePaths[0]) {
      return { canceled: true }
    }

    const folder = result.filePaths[0]

    const indexResult = await walkAndIndex(folder)

    // Remember the selected folder.
    db.prepare(`
      INSERT INTO indexed_folders (path, added_at, status)
      VALUES (?, ?, 'indexed')
      ON CONFLICT(path) DO UPDATE SET status = 'indexed'
    `).run(folder, new Date().toISOString())

    // Persist onboarding completion in SQLite.
    db.prepare(`
      INSERT INTO app_settings (key, value)
      VALUES ('onboarding_completed', 'true')
      ON CONFLICT(key) DO UPDATE SET value = 'true'
    `).run()

    return {
      canceled: false,
      folder,
      ...indexResult
    }
  })

  // Search indexed documents.
  ipcMain.handle('documents:search', (_event, query: string) => {
    const q = String(query ?? '').trim()

    if (!q) {
      return db
        .prepare(`
          SELECT id, name, path, extension, modified_at
          FROM documents
          ORDER BY indexed_at DESC
          LIMIT 100
        `)
        .all()
    }

    return db
      .prepare(`
        SELECT id, name, path, extension, modified_at
        FROM documents
        WHERE name LIKE ? OR content LIKE ?
        ORDER BY CASE WHEN name LIKE ? THEN 0 ELSE 1 END, name
        LIMIT 100
      `)
      .all(`%${q}%`, `%${q}%`, `%${q}%`)
  })

  // Open a document only if it exists in the index.
  ipcMain.handle('documents:open', async (_event, path: string) => {
    const row = db
      .prepare('SELECT path FROM documents WHERE path = ?')
      .get(String(path)) as { path: string } | undefined

    if (!row) {
      return {
        ok: false,
        error: 'Document not found in the local index.'
      }
    }

    const result = await shell.openPath(row.path)

    return result
      ? { ok: false, error: result }
      : { ok: true }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
}).catch(error => {
  console.error('Failed to start BrainDoc:', error)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  try {
    db?.close()
  } catch {
    // Database may not have initialized.
  }
})
