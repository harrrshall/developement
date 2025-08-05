"use client"

import { useState, useMemo } from "react"
import { ChevronDown, ChevronRight, FileText, ImageIcon, Search, CheckCircle, Clock, AlertCircle } from "lucide-react"
import type { PreviewSession, PreviewPage } from "@/lib/types/preview"

interface PreviewSidebarProps {
  session: PreviewSession
  onPageSelect: (pageId: string) => void
  onSearch: () => void
}

export function PreviewSidebar({ session, onPageSelect, onSearch }: PreviewSidebarProps) {
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(new Set())
  const [showThumbnails, setShowThumbnails] = useState(true)

  console.log(`[PreviewSidebar] Rendering with ${session.files.length} files`)

  // Toggle file expansion
  const toggleFileExpansion = (fileId: string) => {
    const newExpanded = new Set(expandedFiles)
    if (newExpanded.has(fileId)) {
      newExpanded.delete(fileId)
    } else {
      newExpanded.add(fileId)
    }
    setExpandedFiles(newExpanded)
    console.log(`[PreviewSidebar] Toggled file ${fileId} expansion`)
  }

  // Get processing statistics
  const stats = useMemo(() => {
    const totalPages = session.files.reduce((sum, file) => sum + file.totalPages, 0)
    const completedPages = session.files.reduce(
      (sum, file) => sum + file.pages.filter((p) => p.processingStatus === "completed").length,
      0,
    )
    const processingPages = session.files.reduce(
      (sum, file) => sum + file.pages.filter((p) => p.processingStatus === "processing").length,
      0,
    )
    const errorPages = session.files.reduce(
      (sum, file) => sum + file.pages.filter((p) => p.processingStatus === "error").length,
      0,
    )

    return { totalPages, completedPages, processingPages, errorPages }
  }, [session.files])

  // Render page status icon
  const renderPageStatus = (page: PreviewPage) => {
    switch (page.processingStatus) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />
      case "processing":
        return <Clock className="w-4 h-4 text-blue-500 animate-spin" />
      case "error":
        return <AlertCircle className="w-4 h-4 text-red-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-400" />
    }
  }

  // Render page thumbnail
  const renderPageThumbnail = (page: PreviewPage) => {
    if (!showThumbnails) return null

    return (
      <div className="w-8 h-10 bg-gray-100 border border-gray-200 rounded flex-shrink-0 overflow-hidden">
        {page.thumbnailUrl ? (
          <img
            src={page.thumbnailUrl || "/placeholder.svg"}
            alt={`Page ${page.pageNumber}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <ImageIcon className="w-3 h-3 text-gray-400" />
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-900">Document Preview</h2>
          <button
            onClick={onSearch}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            title="Search (Ctrl+F)"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        {/* Processing statistics */}
        <div className="text-sm text-gray-600 space-y-1">
          <div className="flex justify-between">
            <span>Total pages:</span>
            <span className="font-medium">{stats.totalPages}</span>
          </div>
          <div className="flex justify-between">
            <span>Completed:</span>
            <span className="font-medium text-green-600">{stats.completedPages}</span>
          </div>
          {stats.processingPages > 0 && (
            <div className="flex justify-between">
              <span>Processing:</span>
              <span className="font-medium text-blue-600">{stats.processingPages}</span>
            </div>
          )}
          {stats.errorPages > 0 && (
            <div className="flex justify-between">
              <span>Errors:</span>
              <span className="font-medium text-red-600">{stats.errorPages}</span>
            </div>
          )}
        </div>

        {/* Progress bar */}
        {stats.totalPages > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Progress</span>
              <span>{Math.round((stats.completedPages / stats.totalPages) * 100)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${(stats.completedPages / stats.totalPages) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* View options */}
        <div className="mt-3 flex items-center justify-between">
          <label className="flex items-center text-sm text-gray-600">
            <input
              type="checkbox"
              checked={showThumbnails}
              onChange={(e) => setShowThumbnails(e.target.checked)}
              className="mr-2 rounded"
            />
            Show thumbnails
          </label>
        </div>
      </div>

      {/* File tree */}
      <div className="flex-1 overflow-y-auto">
        {session.files.length === 0 ? (
          <div className="p-4 text-center text-gray-500">
            <FileText className="w-8 h-8 mx-auto mb-2 text-gray-400" />
            <p>No files to preview</p>
          </div>
        ) : (
          <div className="p-2">
            {session.files
              .sort((a, b) => a.originalOrder - b.originalOrder)
              .map((file) => (
                <div key={file.id} className="mb-2">
                  {/* File header */}
                  <button
                    onClick={() => toggleFileExpansion(file.id)}
                    className="w-full flex items-center p-2 text-left hover:bg-gray-50 rounded-md transition-colors"
                  >
                    {expandedFiles.has(file.id) ? (
                      <ChevronDown className="w-4 h-4 text-gray-500 mr-2" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500 mr-2" />
                    )}
                    <FileText className="w-4 h-4 text-blue-500 mr-2" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{file.name}</div>
                      <div className="text-xs text-gray-500">
                        {file.pages.filter((p) => p.processingStatus === "completed").length}/{file.totalPages} pages
                      </div>
                    </div>
                    <div className="ml-2">
                      {file.processingStatus === "processing" && (
                        <Clock className="w-4 h-4 text-blue-500 animate-spin" />
                      )}
                      {file.processingStatus === "completed" && <CheckCircle className="w-4 h-4 text-green-500" />}
                      {file.processingStatus === "error" && <AlertCircle className="w-4 h-4 text-red-500" />}
                    </div>
                  </button>

                  {/* File pages */}
                  {expandedFiles.has(file.id) && (
                    <div className="ml-6 mt-1 space-y-1">
                      {file.pages
                        .sort((a, b) => a.originalOrder - b.originalOrder)
                        .map((page) => (
                          <button
                            key={page.id}
                            onClick={() => onPageSelect(page.id)}
                            className={`w-full flex items-center p-2 text-left rounded-md transition-colors ${
                              page.isSelected ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50"
                            }`}
                          >
                            {showThumbnails && renderPageThumbnail(page)}
                            <div className="flex-1 min-w-0 ml-2">
                              <div className="flex items-center">
                                <span className="text-sm font-medium text-gray-900">Page {page.pageNumber}</span>
                                {page.hasChanges && (
                                  <span
                                    className="ml-2 w-2 h-2 bg-orange-400 rounded-full"
                                    title="Has unsaved changes"
                                  />
                                )}
                              </div>
                              {page.processingStatus === "completed" && page.confidence && (
                                <div className="text-xs text-gray-500">
                                  Confidence: {Math.round(page.confidence * 100)}%
                                </div>
                              )}
                            </div>
                            <div className="ml-2">{renderPageStatus(page)}</div>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <div className="text-xs text-gray-500 text-center">
          <div>Session: {session.id.substring(0, 8)}...</div>
          <div className="mt-1">Use ← → arrows to navigate pages</div>
        </div>
      </div>
    </div>
  )
}
