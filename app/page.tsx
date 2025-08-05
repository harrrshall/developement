"use client"

import { useState } from "react"
import { FileUploadZone } from "@/components/Upload/FileUploadZone"
import { MarkdownEditor } from "@/components/Editor/MarkdownEditor"
import { LivePreview } from "@/components/Editor/LivePreview"
import { ThinknoteLanding } from "@/components/Landing/ThinknoteLanding"

export default function HomePage() {
  const [markdown, setMarkdown] = useState<string>("")
  const [showEditor, setShowEditor] = useState(false)
  const [error, setError] = useState<string>("")
  const [isDarkMode, setIsDarkMode] = useState(false)
  const [showPreview, setShowPreview] = useState(true)

  const handleProcessingComplete = (processedMarkdown: string) => {
    console.log("Processing completed, markdown length:", processedMarkdown.length)
    setMarkdown(processedMarkdown || "# No Content\n\nNo content was generated from the processed files.")
    setShowEditor(true)
    setError("")
  }

  const handleError = (errorMessage: string) => {
    console.error("Processing error:", errorMessage)
    setError(errorMessage)
    setShowEditor(false)
  }

  const handleBackToUpload = () => {
    setShowEditor(false)
    setMarkdown("")
    setError("")
  }

  if (showEditor && markdown) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={handleBackToUpload}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-2 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Upload
              </button>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                >
                  {showPreview ? "Hide Preview" : "Show Preview"}
                </button>

                <button
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
                >
                  {isDarkMode ? "Light Mode" : "Dark Mode"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex gap-6 h-[calc(100vh-140px)]">
            {/* Editor Panel */}
            <div className={`${showPreview ? "w-1/2" : "w-full"} flex flex-col`}>
              <div className="bg-white rounded-xl shadow-lg border border-gray-200 flex-1 flex flex-col overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 rounded-t-xl">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    Editor
                  </h2>
                </div>
                <div className="flex-1 overflow-hidden">
                  <MarkdownEditor
                    content={markdown}
                    onChange={setMarkdown}
                    isDarkMode={isDarkMode}
                  />
                </div>
              </div>
            </div>

            {/* Preview Panel */}
            {showPreview && (
              <div className="w-1/2 flex flex-col">
                <div className="bg-white rounded-xl shadow-lg border border-gray-200 flex-1 flex flex-col overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 rounded-t-xl">
                    <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                      Live Preview
                    </h2>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <LivePreview content={markdown} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto py-12">
        <ThinknoteLanding />

        <div className="mt-12">
          <FileUploadZone onProcessingComplete={handleProcessingComplete} onError={handleError} />
        </div>

        {error && (
          <div className="mt-6 max-w-4xl mx-auto">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Processing Error</h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>{error}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
