export interface Document {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

export interface PDFOptions {
  format: "A4" | "Letter" | "Legal"
  orientation: "portrait" | "landscape"
  margin: {
    top: number
    right: number
    bottom: number
    left: number
  }
  includeTableOfContents: boolean
  fontSize: number
  fontFamily: string
}

export interface EditorSettings {
  theme: "light" | "dark"
  fontSize: number
  lineNumbers: boolean
  wordWrap: boolean
  autoSave: boolean
  autoSaveInterval: number
}

export interface ToolbarAction {
  id: string
  label: string
  icon: string
  shortcut?: string
  action: () => void
}
