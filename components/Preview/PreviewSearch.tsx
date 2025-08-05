"use client"

import { useState, useEffect, useRef } from "react"
import { Search, X, ArrowUp, ArrowDown } from "lucide-react"
import type { PreviewSession, SearchResult } from "@/lib/types/preview"

interface PreviewSearchProps {
  session: PreviewSession
  onSearch: (query: string) => SearchResult[]
  onClose: () => void
  onResultSelect: (pageId: string) => void
}

export function PreviewSearch({ session, onSearch, onClose, onResultSelect }: PreviewSearchProps) {
  const [query, setQuery] = useState(session.searchQuery || "")
  const [results, setResults] = useState<SearchResult[]>(session.searchResults || [])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isSearching, setIsSearching] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const searchTimeoutRef = useRef<NodeJS.Timeout>()

  console.log(`[PreviewSearch] Search overlay opened with query: "${query}"`)

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Handle search with debouncing
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (query.trim()) {
      setIsSearching(true)
      searchTimeoutRef.current = setTimeout(() => {
        console.log(`[PreviewSearch] Executing search for: "${query}"`)
        const searchResults = onSearch(query)
        setResults(searchResults)
        setSelectedIndex(0)
        setIsSearching(false)
      }, 300)
    } else {
      setResults([])
      setSelectedIndex(0)
      setIsSearching(false)
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [query, onSearch])

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "Escape":
          onClose()
          break
        case "ArrowDown":
          e.preventDefault()
          setSelectedIndex((prev) => Math.min(results.length - 1, prev + 1))
          break
        case "ArrowUp":
          e.preventDefault()
          setSelectedIndex((prev) => Math.max(0, prev - 1))
          break
        case "Enter":
          e.preventDefault()
          if (results[selectedIndex]) {
            handleResultSelect(results[selectedIndex])
          }
          break
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [results, selectedIndex, onClose])

  const handleResultSelect = (result: SearchResult) => {
    console.log(`[PreviewSearch] Selecting result: page ${result.pageNumber} in ${result.fileName}`)
    onResultSelect(result.pageId)
    onClose()
  }

  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text

    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi")
    const parts = text.split(regex)

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 px-1 rounded">
          {part}
        </mark>
      ) : (
        part
      ),
    )
  }

  return (
    <div className="absolute inset-0 bg-black bg-opacity-50 z-50 flex items-start justify-center pt-20">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
        {/* Search header */}
        <div className="flex items-center p-4 border-b border-gray-200">
          <Search className="w-5 h-5 text-gray-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across all pages..."
            className="flex-1 text-lg outline-none"
          />
          {isSearching && <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>}
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search results */}
        <div className="max-h-96 overflow-y-auto">
          {query.trim() && !isSearching && (
            <div className="p-3 border-b border-gray-100 text-sm text-gray-600">
              {results.length} result{results.length !== 1 ? "s" : ""} found
            </div>
          )}

          {results.length === 0 && query.trim() && !isSearching && (
            <div className="p-8 text-center text-gray-500">
              <Search className="w-8 h-8 mx-auto mb-3 text-gray-400" />
              <p>No results found for "{query}"</p>
              <p className="text-sm mt-1">Try different keywords or check spelling</p>
            </div>
          )}

          {results.map((result, index) => (
            <button
              key={`${result.pageId}-${index}`}
              onClick={() => handleResultSelect(result)}
              className={`w-full text-left p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                index === selectedIndex ? "bg-blue-50 border-blue-200" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center text-sm text-gray-600">
                  <span className="font-medium">{result.fileName}</span>
                  <span className="mx-2">•</span>
                  <span>Page {result.pageNumber}</span>
                </div>
                <div className="text-xs text-gray-400">Score: {Math.round(result.relevanceScore)}</div>
              </div>

              <div className="text-sm text-gray-800 leading-relaxed">{highlightMatch(result.context, query)}</div>
            </button>
          ))}
        </div>

        {/* Search footer */}
        {results.length > 0 && (
          <div className="flex items-center justify-between p-3 bg-gray-50 text-xs text-gray-600">
            <div className="flex items-center space-x-4">
              <span>
                {selectedIndex + 1} of {results.length}
              </span>
              <div className="flex items-center space-x-1">
                <ArrowUp className="w-3 h-3" />
                <ArrowDown className="w-3 h-3" />
                <span>Navigate</span>
              </div>
              <div className="flex items-center space-x-1">
                <kbd className="px-1 py-0.5 bg-gray-200 rounded text-xs">Enter</kbd>
                <span>Select</span>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <kbd className="px-1 py-0.5 bg-gray-200 rounded text-xs">Esc</kbd>
              <span>Close</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
