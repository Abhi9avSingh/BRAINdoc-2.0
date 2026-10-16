
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Search,
  FolderOpen,
  FileText,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Database,
  Command,
  CheckCircle2
} from 'lucide-react'
import './style.css'

type Doc = {
  id: number
  name: string
  path: string
  extension: string
  modified_at: string
}

type IndexResult = {
  canceled?: boolean
  folder?: string
  indexed?: number
  skipped?: number
  total?: number
}

declare global {
  interface Window {
    brainDoc: {
      getInfo: () => Promise<{
        name: string
        version: string
        platform: string
      }>
      getOnboardingStatus: () => Promise<{
        completed: boolean
      }>
      chooseAndIndexFolder: () => Promise<IndexResult>
      searchDocuments: (query: string) => Promise<Doc[]>
      openDocument: (
        path: string
      ) => Promise<{ ok: boolean; error?: string }>
    }
  }
}

function App() {
  const [query, setQuery] = useState('')
  const [docs, setDocs] = useState<Doc[]>([])
  const [folder, setFolder] = useState('')
  const [status, setStatus] = useState(
    'Choose a folder to build your local index.'
  )
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState({
    name: 'BrainDoc',
    version: '2.0.0',
    platform: 'desktop'
  })
  const [notice, setNotice] = useState('')
  const [setupComplete, setSetupComplete] = useState<boolean | null>(null)

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const [appInfo, onboarding] = await Promise.all([
          window.brainDoc.getInfo(),
          window.brainDoc.getOnboardingStatus()
        ])

        if (!active) return

        setInfo(appInfo)
        setSetupComplete(onboarding.completed)

        const documents = await window.brainDoc.searchDocuments('')

        if (active) setDocs(documents)
      } catch (error) {
        console.error('BrainDoc initialization failed:', error)

        if (active) {
          setNotice('Could not initialize BrainDoc. Please restart the app.')
          setSetupComplete(false)
        }
      }
    }

    void initialize()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (setupComplete !== true) return

    const timer = setTimeout(() => {
      window.brainDoc.searchDocuments(query)
        .then(setDocs)
        .catch(() => setNotice('Could not search the local index.'))
    }, 180)

    return () => clearTimeout(timer)
  }, [query, setupComplete])

  async function indexFolder() {
    setBusy(true)
    setNotice('')

    try {
      const result = await window.brainDoc.chooseAndIndexFolder()

      if (result.canceled) return

      setFolder(result.folder ?? '')
      setStatus(
        `Indexed ${result.indexed ?? 0} text files · ` +
        `${result.skipped ?? 0} skipped · ` +
        `${result.total ?? 0} documents in local index`
      )

      const documents =
        await window.brainDoc.searchDocuments(query)

      setDocs(documents)

      // Completion is saved by the main process in SQLite.
      // Refresh its status after indexing.
      const onboarding = await window.brainDoc.getOnboardingStatus()
      setSetupComplete(onboarding.completed)
    } catch (error) {
      console.error('Folder indexing failed:', error)
      setNotice('Folder indexing failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function openDoc(doc: Doc) {
    const result = await window.brainDoc.openDocument(doc.path)

    if (!result.ok) {
      setNotice(result.error ?? 'Could not open file.')
    }
  }

  function toggleTheme() {
    const root = document.documentElement
    const isDark = root.getAttribute('data-theme') === 'dark'

    root.setAttribute('data-theme', isDark ? 'light' : 'dark')
  }

  if (setupComplete === null) {
    return (
      <div className="app-shell">
        <main className="main">
          <header className="topbar">
            <div className="local-pill"><span /> LOCAL DATABASE</div>
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              ◐
            </button>
          </header>
          <section className="hero">
            <div className="eyebrow"><Sparkles size={14} /> YOUR SECOND BRAIN</div>
            <h1>Starting BrainDoc…</h1>
            <p>Checking your local workspace.</p>
            {notice && <div className="notice">{notice}</div>}
          </section>
        </main>
      </div>
    )
  }

  // First-launch welcome screen
  if (!setupComplete) {
    return (
      <div className="app-shell">
        <main className="main">
          <header className="topbar">
            <div className="local-pill"><span /> LOCAL DATABASE</div>
            <button
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label="Toggle dark and light theme"
              title="Toggle theme"
            >
              ◐
            </button>
          </header>

          <section className="hero">
            <div className="eyebrow">
              <Sparkles size={14} /> YOUR SECOND BRAIN
            </div>

            <h1>
              Welcome to BrainDoc.
              <br />
              <em>Let's set things up.</em>
            </h1>

            <p>
              Choose a folder containing your notes and documents.
              BrainDoc will create a searchable index on this device.
              Your original files will remain where they are.
            </p>

            <div className="quick-row">
              <span><Database size={14} /> SQLite local index</span>
              <span><ShieldCheck size={14} /> Private by default</span>
              <span><Command size={14} /> Text search</span>
            </div>

            <button
              className="primary-btn"
              onClick={indexFolder}
              disabled={busy}
            >
              <FolderOpen size={17} />
              {busy ? 'Indexing folder…' : 'Choose a folder to get started'}
            </button>

            {notice && <div className="notice">{notice}</div>}
          </section>

          <footer>
            <span><CheckCircle2 size={14} /> First-time setup</span>
            <div className="version">{info.name} v{info.version}</div>
          </footer>
        </main>
      </div>
    )
  }

  // Main workspace
  return (
    <div className="app-shell">
      <main className="main">
        <header className="topbar">
          <div className="local-pill"><span /> LOCAL DATABASE</div>
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle dark and light theme"
            title="Toggle theme"
          >
            ◐
          </button>
        </header>

        <section className="hero">
          <div className="eyebrow">
            <Sparkles size={14} /> YOUR SECOND BRAIN
          </div>

          <h1>
            Find anything.
            <br />
            <em>Remember everything.</em>
          </h1>

          <p>
            Search across your local documents and files
            from one private workspace.
          </p>

          <div className="search-box">
            <Search size={20} />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="Search documents, notes, snippets..."
              autoFocus
            />
            <kbd>ENTER</kbd>
          </div>

          <div className="quick-row">
            <span><Database size={14} /> SQLite local index</span>
            <span><ShieldCheck size={14} /> Private by default</span>
            <span><Command size={14} /> Full-text matching</span>
          </div>
        </section>

        <section className="results-section">
          <div className="section-heading">
            <div>
              <h2>
                {query ? 'Search results' : 'Your indexed documents'}
              </h2>
              <p>
                {query
                  ? `Matches for “${query}”`
                  : 'Files available in your local index'}
              </p>
            </div>

            <button
              className="outline-btn"
              onClick={indexFolder}
              disabled={busy}
            >
              <FolderOpen size={16} />
              {busy ? 'Indexing…' : 'Add folder'}
            </button>
          </div>

          {notice && <div className="notice">{notice}</div>}

          {docs.length ? (
            <div className="doc-list">
              {docs.map(doc => (
                <button
                  className="doc-row"
                  key={doc.id}
                  onClick={() => openDoc(doc)}
                >
                  <div className="file-icon"><FileText size={19} /></div>
                  <div className="doc-info">
                    <strong>{doc.name}</strong>
                    <span>{doc.path}</span>
                  </div>
                  <span className="extension">
                    {doc.extension.replace('.', '') || 'FILE'}
                  </span>
                  <ExternalLink size={16} className="open-icon" />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty">
              <div className="empty-icon"><FolderOpen size={24} /></div>
              <h3>
                {query ? 'No matching documents' : 'Your knowledge base starts here'}
              </h3>
              <p>
                {query
                  ? 'Try another keyword or add a folder containing text documents.'
                  : 'Choose a folder to index supported text-based files.'}
              </p>
              <button
                className="primary-btn"
                onClick={indexFolder}
                disabled={busy}
              >
                <FolderOpen size={17} />
                {busy ? 'Indexing folder…' : 'Choose a folder to index'}
              </button>
            </div>
          )}
        </section>

        <footer>
          <span><CheckCircle2 size={14} /> {status}</span>
          {folder && (
            <span className="folder-path" title={folder}>{folder}</span>
          )}
          <div className="version">{info.name} v{info.version}</div>
        </footer>
      </main>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
