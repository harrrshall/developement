import type { PreviewSession, PreviewFile, PreviewPage, SearchResult, EditHistory } from "@/lib/types/preview"

export class PreviewService {
  private static sessions = new Map<string, PreviewSession>()
  private static editHistory = new Map<string, EditHistory[]>()

  static createSession(sessionId: string): PreviewSession {
    console.log(`[PreviewService] Creating new session: ${sessionId}`)

    const session: PreviewSession = {
      id: sessionId,
      files: [],
      navigationHistory: [],
      searchQuery: "",
      searchResults: [],
      sidebarWidth: 300,
      viewMode: "preview",
      showThumbnails: true,
      totalPages: 0,
      completedPages: 0,
      processingStatus: "idle",
    }

    this.sessions.set(sessionId, session)
    return session
  }

  static getSession(sessionId: string): PreviewSession | null {
    return this.sessions.get(sessionId) || null
  }

  static addFile(sessionId: string, file: PreviewFile): void {
    console.log(`[PreviewService] Adding file to session ${sessionId}:`, file.name)

    const session = this.sessions.get(sessionId)
    if (!session) {
      console.error(`[PreviewService] Session ${sessionId} not found`)
      return
    }

    session.files.push(file)
    session.totalPages += file.totalPages

    // Sort files by original order
    session.files.sort((a, b) => a.originalOrder - b.originalOrder)

    console.log(
      `[PreviewService] Session ${sessionId} now has ${session.files.length} files, ${session.totalPages} total pages`,
    )
  }

  static updatePage(sessionId: string, pageId: string, updates: Partial<PreviewPage>): void {
    console.log(`[PreviewService] Updating page ${pageId} in session ${sessionId}`)

    const session = this.sessions.get(sessionId)
    if (!session) return

    for (const file of session.files) {
      const page = file.pages.find((p) => p.id === pageId)
      if (page) {
        // Store edit history if content changed
        if (updates.markdownContent && updates.markdownContent !== page.markdownContent) {
          this.addEditHistory(pageId, page.markdownContent, updates.markdownContent)
        }

        Object.assign(page, updates)
        page.lastModified = new Date().toISOString()
        page.hasChanges = true

        // Update HTML content if markdown changed
        if (updates.markdownContent) {
          page.htmlContent = this.convertMarkdownToHtml(updates.markdownContent)
        }

        console.log(`[PreviewService] Page ${pageId} updated successfully`)
        break
      }
    }
  }

  static setCurrentPage(sessionId: string, pageId: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) return

    // Update navigation history
    if (session.currentPageId && session.currentPageId !== pageId) {
      session.navigationHistory.push(session.currentPageId)
      // Keep history limited
      if (session.navigationHistory.length > 50) {
        session.navigationHistory.shift()
      }
    }

    session.currentPageId = pageId

    // Find and set current file
    for (const file of session.files) {
      if (file.pages.some((p) => p.id === pageId)) {
        session.currentFileId = file.id
        break
      }
    }

    // Mark page as selected
    for (const file of session.files) {
      for (const page of file.pages) {
        page.isSelected = page.id === pageId
      }
    }

    console.log(`[PreviewService] Current page set to ${pageId}`)
  }

  static searchContent(sessionId: string, query: string): SearchResult[] {
    console.log(`[PreviewService] Searching session ${sessionId} for: "${query}"`)

    const session = this.sessions.get(sessionId)
    if (!session || !query.trim()) {
      return []
    }

    const results: SearchResult[] = []
    const searchTerm = query.toLowerCase()

    for (const file of session.files) {
      for (const page of file.pages) {
        if (page.processingStatus !== "completed") continue

        const content = page.markdownContent.toLowerCase()
        const extractedText = page.extractedText.toLowerCase()

        // Search in both markdown and extracted text
        const markdownMatches = this.findMatches(page.markdownContent, searchTerm)
        const textMatches = this.findMatches(page.extractedText, searchTerm)

        const allMatches = [...markdownMatches, ...textMatches]

        if (allMatches.length > 0) {
          // Get context around first match
          const firstMatch = allMatches[0]
          const contextStart = Math.max(0, firstMatch.start - 50)
          const contextEnd = Math.min(page.markdownContent.length, firstMatch.end + 50)
          const context = page.markdownContent.substring(contextStart, contextEnd)

          results.push({
            pageId: page.id,
            fileId: file.id,
            fileName: file.name,
            pageNumber: page.pageNumber,
            matchText: page.markdownContent.substring(firstMatch.start, firstMatch.end),
            context,
            relevanceScore: this.calculateRelevanceScore(allMatches, page.markdownContent.length),
            matchPositions: allMatches,
          })
        }
      }
    }

    // Sort by relevance score
    results.sort((a, b) => b.relevanceScore - a.relevanceScore)

    session.searchQuery = query
    session.searchResults = results

    console.log(`[PreviewService] Found ${results.length} search results`)
    return results
  }

  private static findMatches(text: string, searchTerm: string): { start: number; end: number }[] {
    const matches: { start: number; end: number }[] = []
    const lowerText = text.toLowerCase()
    let index = 0

    while ((index = lowerText.indexOf(searchTerm, index)) !== -1) {
      matches.push({
        start: index,
        end: index + searchTerm.length,
      })
      index += searchTerm.length
    }

    return matches
  }

  private static calculateRelevanceScore(matches: { start: number; end: number }[], contentLength: number): number {
    const matchCount = matches.length
    const totalMatchLength = matches.reduce((sum, match) => sum + (match.end - match.start), 0)
    const density = totalMatchLength / contentLength

    // Score based on match count and density
    return matchCount * 10 + density * 100
  }

  private static addEditHistory(pageId: string, previousContent: string, newContent: string): void {
    const history = this.editHistory.get(pageId) || []

    history.push({
      id: crypto.randomUUID(),
      pageId,
      timestamp: new Date().toISOString(),
      previousContent,
      newContent,
      changeType: "edit",
    })

    // Keep history limited
    if (history.length > 100) {
      history.shift()
    }

    this.editHistory.set(pageId, history)
  }

  static getEditHistory(pageId: string): EditHistory[] {
    return this.editHistory.get(pageId) || []
  }

  static undoEdit(pageId: string): string | null {
    const history = this.editHistory.get(pageId)
    if (!history || history.length === 0) return null

    const lastEdit = history.pop()!
    return lastEdit.previousContent
  }

  private static convertMarkdownToHtml(markdown: string): string {
    // Basic markdown to HTML conversion
    const html = markdown
      // Headers
      .replace(/^### (.*$)/gim, "<h3>$1</h3>")
      .replace(/^## (.*$)/gim, "<h2>$1</h2>")
      .replace(/^# (.*$)/gim, "<h1>$1</h1>")
      // Bold
      .replace(/\*\*(.*)\*\*/gim, "<strong>$1</strong>")
      // Italic
      .replace(/\*(.*)\*/gim, "<em>$1</em>")
      // Code blocks
      .replace(/```([\s\S]*?)```/gim, "<pre><code>$1</code></pre>")
      // Inline code
      .replace(/`([^`]*)`/gim, "<code>$1</code>")
      // Line breaks
      .replace(/\n/gim, "<br>")

    return html
  }

  static exportSession(sessionId: string, format: "markdown" | "json" | "html"): string {
    console.log(`[PreviewService] Exporting session ${sessionId} as ${format}`)

    const session = this.sessions.get(sessionId)
    if (!session) return ""

    switch (format) {
      case "markdown":
        return this.exportAsMarkdown(session)
      case "json":
        return JSON.stringify(session, null, 2)
      case "html":
        return this.exportAsHtml(session)
      default:
        return ""
    }
  }

  private static exportAsMarkdown(session: PreviewSession): string {
    let markdown = `# Document Export\n\nExported on: ${new Date().toISOString()}\n\n`

    for (const file of session.files) {
      markdown += `## ${file.name}\n\n`

      for (const page of file.pages) {
        if (page.processingStatus === "completed") {
          markdown += `### Page ${page.pageNumber}\n\n`
          markdown += page.markdownContent + "\n\n"
        }
      }
    }

    return markdown
  }

  private static exportAsHtml(session: PreviewSession): string {
    let html = `
<!DOCTYPE html>
<html>
<head>
    <title>Document Export</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .file { margin-bottom: 40px; }
        .page { margin-bottom: 20px; border-left: 3px solid #007acc; padding-left: 20px; }
        .page-header { color: #666; font-size: 14px; margin-bottom: 10px; }
    </style>
</head>
<body>
    <h1>Document Export</h1>
    <p>Exported on: ${new Date().toISOString()}</p>
`

    for (const file of session.files) {
      html += `<div class="file"><h2>${file.name}</h2>`

      for (const page of file.pages) {
        if (page.processingStatus === "completed") {
          html += `
<div class="page">
    <div class="page-header">Page ${page.pageNumber}</div>
    <div class="content">${page.htmlContent}</div>
</div>`
        }
      }

      html += "</div>"
    }

    html += "</body></html>"
    return html
  }

  static clearSession(sessionId: string): void {
    console.log(`[PreviewService] Clearing session ${sessionId}`)
    this.sessions.delete(sessionId)

    // Clear related edit history
    for (const [pageId, history] of this.editHistory.entries()) {
      if (history.length > 0 && history[0].pageId.includes(sessionId)) {
        this.editHistory.delete(pageId)
      }
    }
  }
}
