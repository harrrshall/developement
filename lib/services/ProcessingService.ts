// ProcessingService.ts

interface ProcessingProgress {
  processed: number
  total: number
  status: string
}

export class ProcessingService {
  static async createSession(files: any[]) {
    console.log("Creating session with", files.length, "files")

    const response = await fetch("/api/processing/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ files }),
    })

    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.statusText}`)
    }

    const data = await response.json()
    console.log("Session created:", data.sessionId)
    return data
  }

  static async startProcessing(sessionId: string, files: any[]) {
    console.log("Starting processing for session:", sessionId)

    // Fixed: Changed to match your actual API route
    const response = await fetch("/api/processing/process", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sessionId, files }),
    })

    if (!response.ok) {
      throw new Error(`Failed to start processing: ${response.statusText}`)
    }

    const data = await response.json()
    console.log("Processing started:", data.message)
    return data
  }

  static async pollForCompletion(
    sessionId: string,
    onProgress: (progress: ProcessingProgress) => void,
    onComplete: (markdown: string) => void,
  ) {
    console.log("Starting polling for session completion:", sessionId)

    const pollInterval = 1000 // 1 second
    const maxAttempts = 300 // 5 minutes max

    let attempts = 0

    const poll = async () => {
      try {
        attempts++
        console.log("Getting session status:", sessionId)

        const response = await fetch(`/api/processing/session/${sessionId}`)
        if (!response.ok) {
          throw new Error(`Failed to get session status: ${response.statusText}`)
        }

        const sessionData = await response.json()
        console.log("Session status:", sessionData.status)

        const progress: ProcessingProgress = {
          processed: sessionData.processedFiles,
          total: sessionData.totalFiles,
          status: sessionData.status,
        }

        console.log("Processing progress:", progress)
        onProgress(progress)

        if (sessionData.status === "completed") {
          console.log("Processing completed, getting final markdown")
          const markdown = await this.getFinalMarkdown(sessionId)
          onComplete(markdown)
          return
        }

        if (sessionData.status === "failed") {
          throw new Error("Processing failed: " + sessionData.errors.join(", "))
        }

        if (attempts >= maxAttempts) {
          throw new Error("Processing timeout")
        }

        // Continue polling
        setTimeout(poll, pollInterval)
      } catch (error) {
        console.error("Polling error:", error)
        throw error
      }
    }

    await poll()
  }

  static async getFinalMarkdown(sessionId: string): Promise<string> {
    console.log("[CLIENT] Getting final markdown for session:", sessionId)

    const response = await fetch(`/api/processing/markdown/${sessionId}`)
    if (!response.ok) {
      throw new Error(`Failed to get markdown: ${response.statusText}`)
    }

    const data = await response.json()
    console.log("Final markdown retrieved:", data.markdown.length, "characters")
    return data.markdown
  }

  static async cleanupSession(sessionId: string) {
    console.log("Cleaning up session:", sessionId)

    try {
      const response = await fetch("/api/cleanup/session", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId }),
      })

      if (!response.ok) {
        console.warn("Failed to cleanup session:", response.statusText)
      } else {
        console.log("Session cleaned up successfully")
      }
    } catch (error) {
      console.warn("Session cleanup error:", error)
    }
  }

  static async processFiles(
    files: any[],
    options: {
      onProgress?: (progress: { completed: number; total: number; percentage: number }) => void
      onError?: (error: string) => void
    } = {},
  ): Promise<string> {
    try {
      // Create session
      const sessionData = await this.createSession(files)

      // Start processing
      await this.startProcessing(sessionData.sessionId, files)

      // Return promise that resolves with final markdown
      return new Promise((resolve, reject) => {
        this.pollForCompletion(
          sessionData.sessionId,
          (progress) => {
            const percentage = progress.total > 0 ? (progress.processed / progress.total) * 100 : 0
            options.onProgress?.({
              completed: progress.processed,
              total: progress.total,
              percentage,
            })
          },
          (markdown) => {
            resolve(markdown)
          },
        ).catch((error) => {
          options.onError?.(error.message)
          reject(error)
        })
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Processing failed"
      options.onError?.(errorMessage)
      throw error
    }
  }
}