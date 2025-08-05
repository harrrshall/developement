export interface PreviewPage {
  id: string
  fileId: string
  sessionId: string
  pageNumber: number
  originalOrder: number

  // Content
  originalImageUrl: string
  thumbnailUrl?: string
  markdownContent: string
  htmlContent: string
  extractedText: string

  // Processing
  processingStatus: "pending" | "processing" | "completed" | "error"
  confidence: number
  processingTime: number

  // Navigation & State
  isSelected: boolean
  hasChanges: boolean
  lastModified: string

  // Metadata
  metadata: {
    fileType: string
    originalFileName: string
    dimensions?: { width: number; height: number }
    extractionMethod: string
    modelUsed: string
  }
}

export interface PreviewFile {
  id: string
  sessionId: string
  name: string
  originalOrder: number
  totalPages: number
  pages: PreviewPage[]

  // Processing
  processingStatus: "pending" | "processing" | "completed" | "error"
  completedPages: number

  // Metadata
  fileType: string
  fileSize: number
  uploadedAt: string
  lastModified: string
}

export interface PreviewSession {
  id: string
  files: PreviewFile[]
  currentPageId?: string
  currentFileId?: string

  // Navigation state
  navigationHistory: string[]
  searchQuery: string
  searchResults: SearchResult[]

  // UI state
  sidebarWidth: number
  viewMode: "preview" | "edit" | "compare"
  showThumbnails: boolean

  // Processing
  totalPages: number
  completedPages: number
  processingStatus: "idle" | "processing" | "completed" | "error"
}

export interface SearchResult {
  pageId: string
  fileId: string
  fileName: string
  pageNumber: number
  matchText: string
  context: string
  relevanceScore: number
  matchPositions: { start: number; end: number }[]
}

export interface EditHistory {
  id: string
  pageId: string
  timestamp: string
  previousContent: string
  newContent: string
  changeType: "edit" | "insert" | "delete"
}

export interface PreviewSettings {
  autoSave: boolean
  autoSaveInterval: number
  showLineNumbers: boolean
  enableSpellCheck: boolean
  mathRenderingMode: "katex" | "mathjax"
  theme: "light" | "dark"
}
