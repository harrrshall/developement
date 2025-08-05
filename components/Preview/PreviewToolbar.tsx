"use client"
import { Search, Download, X, FileText, Share2, Settings } from "lucide-react"
import type { PreviewSession } from "@/lib/types/preview"

interface PreviewToolbarProps {
  session: PreviewSession
  onSearch: () => void
  onExport: (format: "markdown" | "json" | "html") => void
  onClose?: () => void
}

export function PreviewToolbar({ session, onSearch, onExport, onClose }: PreviewToolbarProps) {
  console.log(`[PreviewToolbar] Rendering toolbar for session ${session.id}`)

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Left section */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <FileText className="w-5 h-5 text-blue-600" />
            <h1 className="text-lg font-semibold text-gray-900">Document Preview</h1>
          </div>

          <div className="text-sm text-gray-500">
            {session.files.length} file{session.files.length !== 1 ? "s" : ""} • {session.totalPages} page
            {session.totalPages !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center space-x-2">
          {/* Search button */}
          <button
            onClick={onSearch}
            className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
            title="Search content (Ctrl+F)"
          >
            <Search className="w-4 h-4 mr-2" />
            Search
          </button>

          {/* Export dropdown */}
          <div className="relative group">
            <button className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors">
              <Download className="w-4 h-4 mr-2" />
              Export
            </button>

            {/* Dropdown menu */}
            <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
              <div className="py-1">
                <button
                  onClick={() => onExport("markdown")}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <FileText className="w-4 h-4 inline mr-2" />
                  Export as Markdown
                </button>
                <button
                  onClick={() => onExport("html")}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <Share2 className="w-4 h-4 inline mr-2" />
                  Export as HTML
                </button>
                <button
                  onClick={() => onExport("json")}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <Settings className="w-4 h-4 inline mr-2" />
                  Export as JSON
                </button>
              </div>
            </div>
          </div>

          {/* Close button */}
          {onClose && (
            <button
              onClick={onClose}
              className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              title="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Processing status */}
      {session.processingStatus === "processing" && (
        <div className="mt-3 flex items-center text-sm text-blue-600">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
          Processing {session.completedPages}/{session.totalPages} pages...
        </div>
      )}
    </div>
  )
}
