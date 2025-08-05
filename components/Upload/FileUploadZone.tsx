// FileUploadZone.ts
"use client"

import { useState, useCallback } from "react"
import { useDropzone } from "react-dropzone"
import { Upload, File, X, AlertCircle, CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ProcessingService } from "@/lib/services/ProcessingService"

interface FileUpload {
  id: string
  name: string
  size: number
  type: string
  url: string
  originalOrder: number
  pageCount?: number
}

interface FileUploadZoneProps {
  onProcessingComplete?: (markdown: string) => void
  onError?: (error: string) => void
}

export function FileUploadZone({ onProcessingComplete, onError }: FileUploadZoneProps) {
  const [files, setFiles] = useState<FileUpload[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState<string>("")
  const [sessionId, setSessionId] = useState<string | null>(null)

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const newFiles: FileUpload[] = acceptedFiles.map((file, index) => ({
        id: `file-${Date.now()}-${index}`,
        name: file.name,
        size: file.size,
        type: file.type,
        url: URL.createObjectURL(file),
        originalOrder: files.length + index,
        pageCount: file.type === "application/pdf" ? 1 : undefined, // Simplified for demo
      }))

      setFiles((prev) => [...prev, ...newFiles])
    },
    [files.length],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".webp"],
      "application/pdf": [".pdf"],
    },
    multiple: true,
  })

  const removeFile = (fileId: string) => {
    setFiles((prev) => {
      const updated = prev.filter((f) => f.id !== fileId)
      // Clean up object URL
      const fileToRemove = prev.find((f) => f.id === fileId)
      if (fileToRemove) {
        URL.revokeObjectURL(fileToRemove.url)
      }
      return updated
    })
  }

  const handleProcessFiles = async () => {
    if (files.length === 0) {
      onError?.("No files to process")
      return
    }

    setIsProcessing(true)
    setProgress(0)
    setStatus("Creating session...")

    try {
      // Create processing session
      const sessionData = await ProcessingService.createSession(files)
      setSessionId(sessionData.sessionId)
      setStatus("Starting processing...")

      // Start processing
      await ProcessingService.startProcessing(
        sessionData.sessionId,
        files.map((f) => ({
          id: f.id,
          blobUrl: f.url,
          fileName: f.name,
          fileType: f.type,
          originalOrder: f.originalOrder || 0,
        })),
      )
      setStatus("Processing files...")

      // Poll for completion
      await ProcessingService.pollForCompletion(
        sessionData.sessionId,
        (statusUpdate) => {
          const progressPercent = (statusUpdate.processed / statusUpdate.total) * 100
          setProgress(progressPercent)
          setStatus(`Processing... ${statusUpdate.processed}/${statusUpdate.total} files`)
        },
        (markdown) => {
          setStatus("Processing completed!")
          setProgress(100)

          console.log("Processing completed, calling callback with markdown length:", markdown.length)

          // Ensure the callback is a function before calling
          if (typeof onProcessingComplete === "function") {
            onProcessingComplete(markdown)
          } else {
            console.error("onProcessingComplete is not a function:", typeof onProcessingComplete)
            onError?.("Processing completed but callback failed")
          }

          // Cleanup
          setTimeout(() => {
            ProcessingService.cleanupSession(sessionData.sessionId)
            setIsProcessing(false)
            setFiles([])
            setProgress(0)
            setStatus("")
            setSessionId(null)
          }, 2000)
        },
      )
    } catch (error) {
      console.error("Processing error:", error)
      const errorMessage = error instanceof Error ? error.message : "Processing failed"
      setStatus(`Error: ${errorMessage}`)
      onError?.(errorMessage)

      // Cleanup on error
      if (sessionId) {
        ProcessingService.cleanupSession(sessionId)
      }
      setIsProcessing(false)
      setProgress(0)
      setTimeout(() => setStatus(""), 5000)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-6 space-y-6">
      {/* Upload Zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <p className="text-lg font-medium text-gray-900 mb-2">
          {isDragActive ? "Drop files here..." : "Upload your documents"}
        </p>
        <p className="text-sm text-gray-500">Drag and drop images or PDFs, or click to browse</p>
        <p className="text-xs text-gray-400 mt-2">Supports: PNG, JPG, JPEG, WEBP, PDF</p>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-medium">Files to Process ({files.length})</h3>
          <div className="space-y-2">
            {files.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <File className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{file.name}</p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(file.size)} • {file.type}
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => removeFile(file.id)} disabled={isProcessing}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Processing Status */}
      {isProcessing && (
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm font-medium">{status}</span>
          </div>
          <Progress value={progress} className="w-full" />
          <p className="text-xs text-gray-500">{Math.round(progress)}% complete</p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex space-x-3">
        <Button onClick={handleProcessFiles} disabled={files.length === 0 || isProcessing} className="flex-1">
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processing...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4 mr-2" />
              Process Files ({files.length})
            </>
          )}
        </Button>

        {files.length > 0 && !isProcessing && (
          <Button
            variant="outline"
            onClick={() => {
              files.forEach((file) => URL.revokeObjectURL(file.url))
              setFiles([])
            }}
          >
            Clear All
          </Button>
        )}
      </div>

      {/* Status Messages */}
      {status && !isProcessing && (
        <div
          className={`flex items-center space-x-2 p-3 rounded-lg ${
            status.includes("Error") ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {status.includes("Error") ? <AlertCircle className="h-4 w-4" /> : <CheckCircle className="h-4 w-4" />}
          <span className="text-sm">{status}</span>
        </div>
      )}
    </div>
  )
}
