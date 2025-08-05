"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { Edit3, Eye, GitCompare, Save, RotateCcw, ZoomIn, ZoomOut } from "lucide-react"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"
import type { PreviewSession } from "@/lib/types/preview"

interface PreviewContentProps {
  session: PreviewSession
  onPageUpdate: (pageId: string, content: string) => void
  onPageSelect: (pageId: string) => void
}

export function PreviewContent({ session, onPageUpdate, onPageSelect }: PreviewContentProps) {
  const [viewMode, setViewMode] = useState<"preview" | "edit" | "compare">("preview")
  const [editContent, setEditContent] = useState("")
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [zoom, setZoom] = useState(100)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>()

  // Get current page
  const currentPage = session.files.flatMap((f) => f.pages).find((p) => p.id === session.currentPageId)

  console.log(`[PreviewContent] Current page:`, currentPage?.id, `View mode: ${viewMode}`)

  // Update edit content when page changes
  useEffect(() => {
    if (currentPage && viewMode === "edit") {
      setEditContent(currentPage.markdownContent)
      setHasUnsavedChanges(false)
    }
  }, [currentPage, viewMode])

  // Auto-save functionality
  const autoSave = useCallback(() => {
    if (currentPage && hasUnsavedChanges && editContent !== currentPage.markdownContent) {
      console.log(`[PreviewContent] Auto-saving page ${currentPage.id}`)
      onPageUpdate(currentPage.id, editContent)
      setHasUnsavedChanges(false)
    }
  }, [currentPage, hasUnsavedChanges, editContent, onPageUpdate])

  // Handle content change
  const handleContentChange = (value: string) => {
    setEditContent(value)
    setHasUnsavedChanges(true)

    // Clear existing timeout
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current)
    }

    // Set new auto-save timeout
    autoSaveTimeoutRef.current = setTimeout(autoSave, 2000)
  }

  // Manual save
  const handleSave = () => {
    if (currentPage && hasUnsavedChanges) {
      console.log(`[PreviewContent] Manual save for page ${currentPage.id}`)
      onPageUpdate(currentPage.id, editContent)
      setHasUnsavedChanges(false)
    }
  }

  // Reset changes
  const handleReset = () => {
    if (currentPage) {
      setEditContent(currentPage.markdownContent)
      setHasUnsavedChanges(false)
    }
  }

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (viewMode === "edit" && (e.ctrlKey || e.metaKey)) {
        switch (e.key) {
          case "s":
            e.preventDefault()
            handleSave()
            break
          case "z":
            e.preventDefault()
            handleReset()
            break
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [viewMode])

  // Cleanup auto-save timeout
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [])

  if (!currentPage) {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-gray-500">
          <Eye className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <h3 className="text-lg font-medium mb-2">No page selected</h3>
          <p>Select a page from the sidebar to start previewing</p>
        </div>
      </div>
    )
  }

  if (currentPage.processingStatus === "processing") {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h3 className="text-lg font-medium mb-2">Processing page...</h3>
          <p className="text-gray-500">Converting handwritten content to markdown</p>
        </div>
      </div>
    )
  }

  if (currentPage.processingStatus === "error") {
    return (
      <div className="h-full flex items-center justify-center bg-white">
        <div className="text-center text-red-600">
          <div className="w-12 h-12 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <span className="text-2xl">⚠️</span>
          </div>
          <h3 className="text-lg font-medium mb-2">Processing failed</h3>
          <p className="text-gray-500">Unable to process this page</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Content header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-medium text-gray-900">Page {currentPage.pageNumber}</h3>
          {currentPage.confidence && (
            <span className="text-sm text-gray-500">Confidence: {Math.round(currentPage.confidence * 100)}%</span>
          )}
          {hasUnsavedChanges && <span className="text-sm text-orange-600 font-medium">Unsaved changes</span>}
        </div>

        <div className="flex items-center space-x-2">
          {/* View mode toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode("preview")}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === "preview" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Eye className="w-4 h-4 inline mr-1" />
              Preview
            </button>
            <button
              onClick={() => setViewMode("edit")}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === "edit" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <Edit3 className="w-4 h-4 inline mr-1" />
              Edit
            </button>
            <button
              onClick={() => setViewMode("compare")}
              className={`px-3 py-1 text-sm rounded-md transition-colors ${
                viewMode === "compare" ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
              }`}
            >
              <GitCompare className="w-4 h-4 inline mr-1" />
              Compare
            </button>
          </div>

          {/* Zoom controls */}
          <div className="flex items-center space-x-1 border-l border-gray-200 pl-2">
            <button
              onClick={() => setZoom(Math.max(50, zoom - 10))}
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-sm text-gray-600 min-w-[3rem] text-center">{zoom}%</span>
            <button
              onClick={() => setZoom(Math.min(200, zoom + 10))}
              className="p-1 text-gray-500 hover:text-gray-700 rounded"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Edit controls */}
          {viewMode === "edit" && (
            <div className="flex items-center space-x-1 border-l border-gray-200 pl-2">
              <button
                onClick={handleSave}
                disabled={!hasUnsavedChanges}
                className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Save (Ctrl+S)"
              >
                <Save className="w-4 h-4 inline mr-1" />
                Save
              </button>
              <button
                onClick={handleReset}
                disabled={!hasUnsavedChanges}
                className="px-3 py-1 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Reset (Ctrl+Z)"
              >
                <RotateCcw className="w-4 h-4 inline mr-1" />
                Reset
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden">
        {viewMode === "preview" && (
          <div className="h-full overflow-auto p-6" style={{ fontSize: `${zoom}%` }}>
            <div className="max-w-4xl mx-auto">
              <MarkdownRenderer content={currentPage.markdownContent} />
            </div>
          </div>
        )}

        {viewMode === "edit" && (
          <div className="h-full flex flex-col">
            <textarea
              ref={textareaRef}
              value={editContent}
              onChange={(e) => handleContentChange(e.target.value)}
              className="flex-1 p-6 font-mono text-sm border-none outline-none resize-none"
              style={{ fontSize: `${zoom}%` }}
              placeholder="Start editing the markdown content..."
            />
          </div>
        )}

        {viewMode === "compare" && (
          <div className="h-full flex">
            {/* Original image */}
            <div className="w-1/2 border-r border-gray-200 overflow-auto">
              <div className="p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Original Image</h4>
                <div className="bg-gray-50 rounded-lg p-4">
                  {currentPage.originalImageUrl ? (
                    <img
                      src={currentPage.originalImageUrl || "/placeholder.svg"}
                      alt={`Original page ${currentPage.pageNumber}`}
                      className="max-w-full h-auto rounded shadow-sm"
                      style={{ transform: `scale(${zoom / 100})`, transformOrigin: "top left" }}
                    />
                  ) : (
                    <div className="text-center text-gray-500 py-8">
                      <span>Original image not available</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Converted content */}
            <div className="w-1/2 overflow-auto">
              <div className="p-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Converted Content</h4>
                <div className="prose max-w-none" style={{ fontSize: `${zoom}%` }}>
                  <MarkdownRenderer content={currentPage.markdownContent} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="border-t border-gray-200 px-4 py-2 bg-gray-50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span>Processing time: {currentPage.processingTime}ms</span>
            <span>Model: {currentPage.metadata.modelUsed}</span>
            {currentPage.metadata.tokensUsed && <span>Tokens: {currentPage.metadata.tokensUsed}</span>}
          </div>
          <div>Last modified: {new Date(currentPage.lastModified).toLocaleTimeString()}</div>
        </div>
      </div>
    </div>
  )
}
