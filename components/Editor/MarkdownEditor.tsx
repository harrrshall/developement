"use client"

import { useRef, useEffect } from "react"

interface MarkdownEditorProps {
  content: string
  onChange: (content: string) => void
  isDarkMode: boolean
}

export function MarkdownEditor({ content, onChange, isDarkMode }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Debug logging
  useEffect(() => {
    console.log("MarkdownEditor content:", content)
    console.log("Content length:", content.length)
    console.log("Content lines:", content.split("\n").length)
  }, [content])

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Tab key handling
      if (e.key === "Tab") {
        e.preventDefault()
        const start = textarea.selectionStart
        const end = textarea.selectionEnd
        const value = textarea.value
        const newValue = value.substring(0, start) + "  " + value.substring(end)
        onChange(newValue)

        // Set cursor position after the inserted spaces
        setTimeout(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2
        }, 0)
      }

      // Keyboard shortcuts
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case "b":
            e.preventDefault()
            insertText("**", "**")
            break
          case "i":
            e.preventDefault()
            insertText("*", "*")
            break
          case "k":
            e.preventDefault()
            insertText("[", "](url)")
            break
        }
      }
    }

    const insertText = (before: string, after: string) => {
      const start = textarea.selectionStart
      const end = textarea.selectionEnd
      const selectedText = textarea.value.substring(start, end)
      const newText = before + selectedText + after
      const newValue = textarea.value.substring(0, start) + newText + textarea.value.substring(end)
      onChange(newValue)

      setTimeout(() => {
        textarea.selectionStart = start + before.length
        textarea.selectionEnd = start + before.length + selectedText.length
        textarea.focus()
      }, 0)
    }

    textarea.addEventListener("keydown", handleKeyDown)
    return () => textarea.removeEventListener("keydown", handleKeyDown)
  }, [onChange])

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full h-full p-4 resize-none border-none outline-none font-mono text-sm leading-relaxed ${isDarkMode
            ? "bg-gray-800 text-gray-100 placeholder-gray-400"
            : "bg-white text-gray-900 placeholder-gray-500"
            }`}
          placeholder="Start writing your markdown with LaTeX equations..."
          spellCheck={false}
          style={{
            lineHeight: '1.5rem',
            paddingLeft: '3rem',
            zIndex: 1,
            position: 'relative'
          }}
        />

        {/* Line numbers overlay */}
        <div
          className={`absolute left-0 top-0 p-4 pointer-events-none select-none font-mono text-sm leading-relaxed ${isDarkMode ? "text-gray-500" : "text-gray-400"
            }`}
          style={{
            lineHeight: '1.5rem',
            width: '2.5rem',
            zIndex: 0
          }}
        >
          {content.split("\n").map((_, index) => (
            <div key={index} className="text-right pr-2">
              {index + 1}
            </div>
          ))}
        </div>
      </div>

      <div
        className={`px-4 py-2 text-xs border-t ${isDarkMode ? "bg-gray-800 border-gray-700 text-gray-400" : "bg-gray-50 border-gray-200 text-gray-600"
          }`}
      >
        Lines: {content.split("\n").length} | Characters: {content.length} | Words:{" "}
        {content.trim() ? content.trim().split(/\s+/).length : 0}
      </div>
    </div>
  )
}
