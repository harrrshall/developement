"use client"

import type React from "react"
import { useState, useEffect, useCallback } from "react"
import { PreviewSidebar } from "./PreviewSidebar"
import { PreviewContent } from "./PreviewContent"
import { PreviewToolbar } from "./PreviewToolbar"
import { PreviewSearch } from "./PreviewSearch"
import { PreviewService } from "@/lib/services/PreviewService"
import type { PreviewSession, PreviewFile, PreviewPage } from "@/lib/types/preview"

interface PreviewSystemProps {
  sessionId: string
  files: PreviewFile[]
  onClose?: () => void
}

export function PreviewSystem({ sessionId, files, onClose }: PreviewSystemProps) {
  const [session, setSession] = useState<PreviewSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [sidebarWidth, setSidebarWidth] = useState(300)
  const [showSearch, setShowSearch] = useState(false)
  const [isResizing, setIsResizing] = useState(false)

  console.log(`[PreviewSystem] Initializing with session ${sessionId}, ${files.length} files`)

  // Initialize session
  useEffect(() => {
    console.log(`[PreviewSystem] Setting up session ${sessionId}`)

    let currentSession = PreviewService.getSession(sessionId)
    if (!currentSession) {
      currentSession = PreviewService.createSession(sessionId)
    }

    // Add files to session
    files.forEach((file) => {
      PreviewService.addFile(sessionId, file)
    })

    // Set first page as current if none selected
    if (!currentSession.currentPageId && files.length > 0 && files[0].pages.length > 0) {
      PreviewService.setCurrentPage(sessionId, files[0].pages[0].id)
    }

    setSession(currentSession)
    setIsLoading(false)

    console.log(`[PreviewSystem] Session initialized with ${files.length} files`)
  }, [sessionId, files])

  // Update session state
  const updateSession = useCallback(() => {
    const updatedSession = PreviewService.getSession(sessionId)
    if (updatedSession) {
      setSession({ ...updatedSession })
    }
  }, [sessionId])

  // Handle page selection
  const handlePageSelect = useCallback(
    (pageId: string) => {
      console.log(`[PreviewSystem] Selecting page: ${pageId}`)
      PreviewService.setCurrentPage(sessionId, pageId)
      updateSession()
    },
    [sessionId, updateSession],
  )

  // Handle page content update
  const handlePageUpdate = useCallback(
    (pageId: string, content: string) => {
      console.log(`[PreviewSystem] Updating page ${pageId} content`)
      PreviewService.updatePage(sessionId, pageId, {
        markdownContent: content,
        hasChanges: true,
      })
      updateSession()
    },
    [sessionId, updateSession],
  )

  // Handle search
  const handleSearch = useCallback(
    (query: string) => {
      console.log(`[PreviewSystem] Searching for: "${query}"`)
      const results = PreviewService.searchContent(sessionId, query)
      updateSession()
      return results
    },
    [sessionId, updateSession],
  )

  // Handle sidebar resize
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      setIsResizing(true)

      const startX = e.clientX
      const startWidth = sidebarWidth

      const handleMouseMove = (e: MouseEvent) => {
        const newWidth = Math.max(200, Math.min(600, startWidth + (e.clientX - startX)))
        setSidebarWidth(newWidth)
      }

      const handleMouseUp = () => {
        setIsResizing(false)
        document.removeEventListener("mousemove", handleMouseMove)
        document.removeEventListener("mouseup", handleMouseUp)
      }

      document.addEventListener("mousemove", handleMouseMove)
      document.addEventListener("mouseup", handleMouseUp)
    },
    [sidebarWidth],
  )

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case "f":
            e.preventDefault()
            setShowSearch(true)
            break
          case "s":
            e.preventDefault()
            // Auto-save is handled automatically
            console.log("[PreviewSystem] Auto-save triggered")
            break
          case "z":
            if (session?.currentPageId) {
              e.preventDefault()
              const previousContent = PreviewService.undoEdit(session.currentPageId)
              if (previousContent) {
                PreviewService.updatePage(sessionId, session.currentPageId, {
                  markdownContent: previousContent,
                })
                updateSession()
              }
            }
            break
        }
      }

      // Navigation shortcuts
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        switch (e.key) {
          case "ArrowLeft":
            if (session?.currentPageId) {
              const currentPage = getCurrentPage()
              if (currentPage) {
                const prevPage = getPreviousPage(currentPage)
                if (prevPage) {
                  handlePageSelect(prevPage.id)
                }
              }
            }
            break
          case "ArrowRight":
            if (session?.currentPageId) {
              const currentPage = getCurrentPage()
              if (currentPage) {
                const nextPage = getNextPage(currentPage)
                if (nextPage) {
                  handlePageSelect(nextPage.id)
                }
              }
            }
            break
          case "Escape":
            setShowSearch(false)
            break
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [session, sessionId, updateSession, handlePageSelect])

  // Helper functions
  const getCurrentPage = (): PreviewPage | null => {
    if (!session?.currentPageId) return null

    for (const file of session.files) {
      const page = file.pages.find((p) => p.id === session.currentPageId)
      if (page) return page
    }
    return null
  }

  const getPreviousPage = (currentPage: PreviewPage): PreviewPage | null => {
    if (!session) return null

    const allPages = session.files
      .flatMap((f) => f.pages)
      .sort((a, b) => {
        if (a.fileId !== b.fileId) {
          const fileA = session.files.find((f) => f.id === a.fileId)
          const fileB = session.files.find((f) => f.id === b.fileId)
          return (fileA?.originalOrder || 0) - (fileB?.originalOrder || 0)
        }
        return a.originalOrder - b.originalOrder
      })

    const currentIndex = allPages.findIndex((p) => p.id === currentPage.id)
    return currentIndex > 0 ? allPages[currentIndex - 1] : null
  }

  const getNextPage = (currentPage: PreviewPage): PreviewPage | null => {
    if (!session) return null

    const allPages = session.files
      .flatMap((f) => f.pages)
      .sort((a, b) => {
        if (a.fileId !== b.fileId) {
          const fileA = session.files.find((f) => f.id === a.fileId)
          const fileB = session.files.find((f) => f.id === b.fileId)
          return (fileA?.originalOrder || 0) - (fileB?.originalOrder || 0)
        }
        return a.originalOrder - b.originalOrder
      })

    const currentIndex = allPages.findIndex((p) => p.id === currentPage.id)
    return currentIndex < allPages.length - 1 ? allPages[currentIndex + 1] : null
  }

  if (isLoading || !session) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading preview system...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="bg-white border-r border-gray-200 flex-shrink-0 relative" style={{ width: sidebarWidth }}>
        <PreviewSidebar session={session} onPageSelect={handlePageSelect} onSearch={() => setShowSearch(true)} />

        {/* Resize handle */}
        <div
          className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500 transition-colors ${
            isResizing ? "bg-blue-500" : "bg-transparent"
          }`}
          onMouseDown={handleMouseDown}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <PreviewToolbar
          session={session}
          onSearch={() => setShowSearch(true)}
          onExport={(format) => {
            const exported = PreviewService.exportSession(sessionId, format)
            console.log(`[PreviewSystem] Exported as ${format}:`, exported.length, "characters")

            // Download the exported content
            const blob = new Blob([exported], {
              type: format === "json" ? "application/json" : "text/plain",
            })
            const url = URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = url
            a.download = `export-${sessionId}.${format}`
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            URL.revokeObjectURL(url)
          }}
          onClose={onClose}
        />

        {/* Search overlay */}
        {showSearch && (
          <PreviewSearch
            session={session}
            onSearch={handleSearch}
            onClose={() => setShowSearch(false)}
            onResultSelect={handlePageSelect}
          />
        )}

        {/* Content area */}
        <div className="flex-1 overflow-hidden">
          <PreviewContent session={session} onPageUpdate={handlePageUpdate} onPageSelect={handlePageSelect} />
        </div>
      </div>
    </div>
  )
}
