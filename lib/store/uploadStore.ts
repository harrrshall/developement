import { create } from "zustand"
import type { ProcessingSession, FileUpload } from "@/lib/types/upload"

interface UploadState {
  currentSession: ProcessingSession | null
  uploadedFiles: FileUpload[]
  isUploading: boolean
  isProcessing: boolean
  processingProgress: number
  error: string | null

  // Actions
  setCurrentSession: (session: ProcessingSession | null) => void
  addUploadedFile: (file: FileUpload) => void
  removeUploadedFile: (fileId: string) => void
  setUploading: (isUploading: boolean) => void
  setProcessing: (isProcessing: boolean) => void
  setProcessingProgress: (progress: number) => void
  setError: (error: string | null) => void
  clearAll: () => void
}

export const useUploadStore = create<UploadState>((set) => ({
  currentSession: null,
  uploadedFiles: [],
  isUploading: false,
  isProcessing: false,
  processingProgress: 0,
  error: null,

  setCurrentSession: (session) => set({ currentSession: session }),
  addUploadedFile: (file) =>
    set((state) => ({
      uploadedFiles: [...state.uploadedFiles, file],
    })),
  removeUploadedFile: (fileId) =>
    set((state) => ({
      uploadedFiles: state.uploadedFiles.filter((f) => f.id !== fileId),
    })),
  setUploading: (isUploading) => set({ isUploading }),
  setProcessing: (isProcessing) => set({ isProcessing }),
  setProcessingProgress: (progress) => set({ processingProgress: progress }),
  setError: (error) => set({ error }),
  clearAll: () =>
    set({
      currentSession: null,
      uploadedFiles: [],
      isUploading: false,
      isProcessing: false,
      processingProgress: 0,
      error: null,
    }),
}))
