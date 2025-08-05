export interface ProcessingSession {
  id: string
  status: "uploading" | "processing" | "completed" | "error"
  createdAt: string
  updatedAt: string
  totalFiles: number
  processedFiles: number
  totalPages: number
  processedPages: number
  errorMessage?: string
  expiresAt: string
}

export interface FileUpload {
  id: string
  sessionId: string
  fileName: string
  fileSize: number
  fileType: string
  blobUrl: string
  uploadedAt: string
  status: "uploaded" | "processing" | "processed" | "error"
  metadata: FileMetadata
  securityScan: SecurityScanResult
}

export interface FileMetadata {
  originalName: string
  mimeType: string
  size: number
  checksum: string
  dimensions?: { width: number; height: number }
  pageCount?: number
  createdAt: string
}

export interface SecurityScanResult {
  isClean: boolean
  threats: string[]
  scanTimestamp: string
  confidence: number
}

export interface PageExtraction {
  id: string
  fileId: string
  sessionId: string
  pageNumber: number
  imageUrl: string
  originalOrder: number
  extractedText?: string
  confidence?: number
  processingTime?: number
  processedAt?: string
  status: "pending" | "processing" | "completed" | "error"
}

export interface ProcessingQueue {
  id: string
  sessionId: string
  fileId: string
  pageId?: string
  priority: number
  status: "queued" | "processing" | "completed" | "failed"
  attempts: number
  maxAttempts: number
  createdAt: string
  startedAt?: string
  completedAt?: string
  errorMessage?: string
}

export interface AIProcessingResult {
  id: string
  sessionId: string
  fileId: string
  pageId?: string
  originalText: string
  markdownOutput: string
  confidence: number
  processingTime: number
  createdAt: string
  metadata: {
    modelUsed: string
    tokensUsed: number
    processingSteps: string[]
  }
}

export interface ResourceUsage {
  sessionId: string
  memoryUsed: number
  processingTime: number
  apiCalls: number
  blobStorage: number
  timestamp: string
}

export type SupportedFileType = "image/png" | "image/jpeg" | "image/jpg" | "image/webp" | "application/pdf"

export interface UploadConfig {
  maxFileSize: number // 50MB
  maxFiles: number
  supportedTypes: SupportedFileType[]
  sessionTimeout: number // 24 hours
  maxConcurrentProcessing: number
}

export interface ProcessingError {
  code: string
  message: string
  details?: any
  recoverable: boolean
  timestamp: string
}
