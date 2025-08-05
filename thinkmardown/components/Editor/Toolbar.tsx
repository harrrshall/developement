"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Bold,
  Italic,
  Link,
  ImageIcon,
  Code,
  Table,
  Download,
  Upload,
  Eye,
  EyeOff,
  Sun,
  Moon,
  FileText,
  Sigma,
} from "lucide-react"
import { useRef } from "react"

interface ToolbarProps {
  onAction: (action: string, value?: string) => void
  onExport: (format: string) => void
  onImport: (event: React.ChangeEvent<HTMLInputElement>) => void
  onTogglePreview: () => void
  onToggleTheme: () => void
  isPreviewMode: boolean
  isDarkMode: boolean
  isGeneratingPDF: boolean
}

export function Toolbar({
  onAction,
  onExport,
  onImport,
  onTogglePreview,
  onToggleTheme,
  isPreviewMode,
  isDarkMode,
  isGeneratingPDF,
}: ToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div
      className={`border-b p-2 flex flex-wrap items-center gap-2 ${
        isDarkMode ? "bg-gray-800 border-gray-700" : "bg-white border-gray-200"
      }`}
    >
      {/* Text formatting */}
      <div className="flex items-center gap-1 border-r pr-2 border-gray-300 dark:border-gray-600">
        <Button variant="ghost" size="sm" onClick={() => onAction("bold")} title="Bold (Ctrl+B)">
          <Bold className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onAction("italic")} title="Italic (Ctrl+I)">
          <Italic className="h-4 w-4" />
        </Button>
      </div>

      {/* Headings */}
      <div className="flex items-center gap-1 border-r pr-2 border-gray-300 dark:border-gray-600">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAction("heading", "#")}
          title="Heading 1"
          className="text-xs font-bold"
        >
          H1
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAction("heading", "##")}
          title="Heading 2"
          className="text-xs font-bold"
        >
          H2
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAction("heading", "###")}
          title="Heading 3"
          className="text-xs font-bold"
        >
          H3
        </Button>
      </div>

      {/* Insert elements */}
      <div className="flex items-center gap-1 border-r pr-2 border-gray-300 dark:border-gray-600">
        <Button variant="ghost" size="sm" onClick={() => onAction("link")} title="Insert Link (Ctrl+K)">
          <Link className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onAction("image")} title="Insert Image">
          <ImageIcon className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onAction("code")} title="Code Block">
          <Code className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onAction("table")} title="Insert Table">
          <Table className="h-4 w-4" />
        </Button>
      </div>

      {/* Math */}
      <div className="flex items-center gap-1 border-r pr-2 border-gray-300 dark:border-gray-600">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onAction("math-inline")}
          title="Inline Math"
          className="text-xs"
        >
          $x$
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onAction("math-block")} title="Block Math">
          <Sigma className="h-4 w-4" />
        </Button>
      </div>

      {/* File operations */}
      <div className="flex items-center gap-1 border-r pr-2 border-gray-300 dark:border-gray-600">
        <Button variant="ghost" size="sm" onClick={handleImportClick} title="Import Markdown">
          <Upload className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onExport("markdown")} title="Export Markdown">
          <FileText className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onExport("pdf")} disabled={isGeneratingPDF} title="Export PDF">
          <Download className="h-4 w-4" />
          {isGeneratingPDF && <span className="ml-1 text-xs">...</span>}
        </Button>
      </div>

      {/* View controls */}
      <div className="flex items-center gap-1 ml-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={onTogglePreview}
          title={isPreviewMode ? "Show Editor" : "Preview Only"}
        >
          {isPreviewMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </Button>
        <Button variant="ghost" size="sm" onClick={onToggleTheme} title={isDarkMode ? "Light Mode" : "Dark Mode"}>
          {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
      </div>

      <Input ref={fileInputRef} type="file" accept=".md,.txt" onChange={onImport} className="hidden" />
    </div>
  )
}
