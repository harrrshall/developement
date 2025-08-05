export class StorageService {
  private static readonly DOCUMENT_KEY = "markdown-editor-document"
  private static readonly THEME_KEY = "markdown-editor-theme"
  private static readonly RECENT_DOCS_KEY = "markdown-editor-recent"

  static saveDocument(content: string): void {
    try {
      localStorage.setItem(this.DOCUMENT_KEY, content)
      this.addToRecent(content.slice(0, 100) + "...", new Date().toISOString())
    } catch (error) {
      console.warn("Failed to save document to localStorage:", error)
    }
  }

  static loadDocument(): string | null {
    try {
      return localStorage.getItem(this.DOCUMENT_KEY)
    } catch (error) {
      console.warn("Failed to load document from localStorage:", error)
      return null
    }
  }

  static setTheme(theme: "light" | "dark"): void {
    try {
      localStorage.setItem(this.THEME_KEY, theme)
    } catch (error) {
      console.warn("Failed to save theme to localStorage:", error)
    }
  }

  static getTheme(): "light" | "dark" {
    try {
      const theme = localStorage.getItem(this.THEME_KEY)
      return theme === "dark" ? "dark" : "light"
    } catch (error) {
      console.warn("Failed to load theme from localStorage:", error)
      return "light"
    }
  }

  private static addToRecent(preview: string, timestamp: string): void {
    try {
      const recent = this.getRecentDocuments()
      const newDoc = { preview, timestamp }
      const updated = [newDoc, ...recent.slice(0, 9)] // Keep last 10
      localStorage.setItem(this.RECENT_DOCS_KEY, JSON.stringify(updated))
    } catch (error) {
      console.warn("Failed to update recent documents:", error)
    }
  }

  static getRecentDocuments(): Array<{ preview: string; timestamp: string }> {
    try {
      const recent = localStorage.getItem(this.RECENT_DOCS_KEY)
      return recent ? JSON.parse(recent) : []
    } catch (error) {
      console.warn("Failed to load recent documents:", error)
      return []
    }
  }

  static clearStorage(): void {
    try {
      localStorage.removeItem(this.DOCUMENT_KEY)
      localStorage.removeItem(this.RECENT_DOCS_KEY)
    } catch (error) {
      console.warn("Failed to clear storage:", error)
    }
  }
}
