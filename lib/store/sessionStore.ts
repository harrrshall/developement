import { writeFileSync, readFileSync, existsSync } from 'fs'
import { join } from 'path'

export interface ProcessingSession {
  id: string
  status: "pending" | "processing" | "completed" | "failed"
  files: Array<{
    id: string
    name: string
    type: string
    size: number
    url: string
    originalOrder: number
    pageCount?: number
  }>
  totalFiles: number
  processedFiles: number
  errors: string[]
  createdAt: Date
  updatedAt: Date
  markdown?: string
}

export interface AIProcessingResult {
  id: string
  sessionId: string
  fileName: string
  pageNumber?: number
  originalOrder: number
  status: "processing" | "completed" | "failed"
  markdown?: string
  confidence?: number
  processingTime?: number
  error?: string
  createdAt: Date
  updatedAt: Date
}

class SessionStore {
  private sessions = new Map<string, ProcessingSession>()
  private results = new Map<string, AIProcessingResult[]>()
  private markdown = new Map<string, string>()
  private storageFile: string

  constructor() {
    // Use a file in the project root for persistent storage
    this.storageFile = join(process.cwd(), '.session-store.json')
    this.loadFromFile()
  }

  private saveToFile() {
    try {
      const data = {
        sessions: Array.from(this.sessions.entries()),
        results: Array.from(this.results.entries()),
        markdown: Array.from(this.markdown.entries()),
        timestamp: new Date().toISOString()
      }
      writeFileSync(this.storageFile, JSON.stringify(data, null, 2))
    } catch (error) {
      console.warn('Failed to save session store to file:', error)
    }
  }

  private loadFromFile() {
    try {
      if (existsSync(this.storageFile)) {
        const data = JSON.parse(readFileSync(this.storageFile, 'utf8'))

        // Convert date strings back to Date objects
        if (data.sessions) {
          this.sessions = new Map(data.sessions.map(([id, session]: [string, any]) => [
            id,
            {
              ...session,
              createdAt: new Date(session.createdAt),
              updatedAt: new Date(session.updatedAt)
            }
          ]))
        }

        if (data.results) {
          this.results = new Map(data.results.map(([id, results]: [string, any[]]) => [
            id,
            results.map(result => ({
              ...result,
              createdAt: new Date(result.createdAt),
              updatedAt: new Date(result.updatedAt)
            }))
          ]))
        }

        if (data.markdown) {
          this.markdown = new Map(data.markdown)
        }

        console.log(`[SERVER] Loaded ${this.sessions.size} sessions from file`)
      }
    } catch (error) {
      console.warn('Failed to load session store from file:', error)
    }
  }

  createSession(files: any[]): ProcessingSession {
    const sessionId = crypto.randomUUID()
    const session: ProcessingSession = {
      id: sessionId,
      status: "pending",
      files: files.map((file, index) => ({
        id: file.id || `file-${index}`,
        name: file.name,
        type: file.type,
        size: file.size,
        url: file.url,
        originalOrder: file.originalOrder || index,
        pageCount: file.pageCount,
      })),
      totalFiles: files.length,
      processedFiles: 0,
      errors: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    this.sessions.set(sessionId, session)
    this.results.set(sessionId, [])
    this.saveToFile()
    console.log(`[SERVER] Session created: ${sessionId} with ${files.length} files`)
    return session
  }

  getSession(sessionId: string): ProcessingSession | undefined {
    console.log(`[SERVER] Getting session: ${sessionId}`)
    const session = this.sessions.get(sessionId)
    if (!session) {
      console.log(`[SERVER] Session not found: ${sessionId}`)
      console.log(`[SERVER] Available sessions:`, Array.from(this.sessions.keys()))
    }
    return session
  }

  updateSession(sessionId: string, updates: Partial<ProcessingSession>): void {
    const session = this.sessions.get(sessionId)
    if (session) {
      Object.assign(session, updates, { updatedAt: new Date() })
      this.sessions.set(sessionId, session)
      this.saveToFile()
      console.log(`[SERVER] Session updated: ${sessionId}`, updates)
    } else {
      console.warn(`[SERVER] Attempted to update non-existent session: ${sessionId}`)
    }
  }

  addResult(result: AIProcessingResult): void {
    const results = this.results.get(result.sessionId) || []
    results.push(result)
    this.results.set(result.sessionId, results)
    this.saveToFile()
    console.log(`[SERVER] Result added for session: ${result.sessionId}`)
  }

  getResults(sessionId: string): AIProcessingResult[] {
    return this.results.get(sessionId) || []
  }

  setMarkdown(sessionId: string, markdown: string): void {
    this.markdown.set(sessionId, markdown)
    this.saveToFile()
    console.log(`[SERVER] Markdown stored for session: ${sessionId} ${markdown.length} characters`)
  }

  getMarkdown(sessionId: string): string | undefined {
    console.log(`[SERVER] Getting final markdown for session: ${sessionId}`)
    return this.markdown.get(sessionId)
  }

  deleteSession(sessionId: string): void {
    this.sessions.delete(sessionId)
    this.results.delete(sessionId)
    this.markdown.delete(sessionId)
    this.saveToFile()
    console.log(`[SERVER] Session deleted: ${sessionId}`)
  }

  cleanup(): void {
    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)

    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.updatedAt < oneHourAgo) {
        this.deleteSession(sessionId)
      }
    }
  }

  // Debug method to list all sessions
  listSessions(): string[] {
    return Array.from(this.sessions.keys())
  }
}

export const sessionStore = new SessionStore()

// Cleanup old sessions every 30 minutes
setInterval(
  () => {
    sessionStore.cleanup()
  },
  30 * 60 * 1000,
)
