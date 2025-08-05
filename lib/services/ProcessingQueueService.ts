import type { ProcessingQueue, PageExtraction, AIProcessingResult } from "@/lib/types/upload"

export class ProcessingQueueService {
  private static readonly MAX_CONCURRENT_JOBS = 3
  private static readonly MAX_RETRIES = 3
  private static readonly RETRY_DELAYS = [1000, 5000, 15000] // Progressive backoff

  private static activeJobs = new Map<string, Promise<void>>()
  private static queue: ProcessingQueue[] = []

  static async addToQueue(sessionId: string, fileId: string, pageId?: string, priority = 1): Promise<string> {
    const queueItem: ProcessingQueue = {
      id: crypto.randomUUID(),
      sessionId,
      fileId,
      pageId,
      priority,
      status: "queued",
      attempts: 0,
      maxAttempts: this.MAX_RETRIES,
      createdAt: new Date().toISOString(),
    }

    this.queue.push(queueItem)
    this.queue.sort((a, b) => b.priority - a.priority) // Higher priority first

    // Start processing if we have capacity
    this.processQueue()

    return queueItem.id
  }

  private static async processQueue(): Promise<void> {
    if (this.activeJobs.size >= this.MAX_CONCURRENT_JOBS) {
      return // At capacity
    }

    const nextJob = this.queue.find((job) => job.status === "queued")
    if (!nextJob) {
      return // No jobs to process
    }

    // Mark job as processing
    nextJob.status = "processing"
    nextJob.startedAt = new Date().toISOString()

    // Create processing promise
    const processingPromise = this.processJob(nextJob).finally(() => {
      this.activeJobs.delete(nextJob.id)
      // Try to process next job
      setTimeout(() => this.processQueue(), 100)
    })

    this.activeJobs.set(nextJob.id, processingPromise)

    // Continue processing other jobs if we still have capacity
    if (this.activeJobs.size < this.MAX_CONCURRENT_JOBS) {
      setTimeout(() => this.processQueue(), 100)
    }
  }

  private static async processJob(job: ProcessingQueue): Promise<void> {
    try {
      console.log(`Processing job ${job.id} for session ${job.sessionId}`)

      if (job.pageId) {
        // Process individual page
        await this.processPage(job)
      } else {
        // Process entire file
        await this.processFile(job)
      }

      job.status = "completed"
      job.completedAt = new Date().toISOString()

      console.log(`Job ${job.id} completed successfully`)
    } catch (error) {
      console.error(`Job ${job.id} failed:`, error)

      job.attempts++
      job.errorMessage = error.message

      if (job.attempts < job.maxAttempts) {
        // Retry with exponential backoff
        const delay = this.RETRY_DELAYS[job.attempts - 1] || 15000

        setTimeout(() => {
          job.status = "queued"
          job.errorMessage = undefined
          this.processQueue()
        }, delay)

        console.log(`Job ${job.id} will retry in ${delay}ms (attempt ${job.attempts}/${job.maxAttempts})`)
      } else {
        job.status = "failed"
        console.error(`Job ${job.id} failed permanently after ${job.attempts} attempts`)
      }
    }
  }

  private static async processPage(job: ProcessingQueue): Promise<void> {
    // Get page data
    const pageData = await this.getPageData(job.pageId!)
    if (!pageData) {
      throw new Error(`Page ${job.pageId} not found`)
    }

    // Process with Gemini API
    const result = await this.callGeminiAPI(pageData.imageUrl, job.sessionId)

    // Save result
    await this.saveProcessingResult({
      id: crypto.randomUUID(),
      sessionId: job.sessionId,
      fileId: job.fileId,
      pageId: job.pageId,
      originalText: result.extractedText,
      markdownOutput: result.markdown,
      confidence: result.confidence,
      processingTime: Date.now() - new Date(job.startedAt!).getTime(),
      createdAt: new Date().toISOString(),
      metadata: {
        modelUsed: "gemini-1.5-flash",
        tokensUsed: result.tokensUsed || 0,
        processingSteps: ["image_analysis", "text_extraction", "markdown_conversion"],
      },
    })

    // Update page status
    await this.updatePageStatus(job.pageId!, "completed")
  }

  private static async processFile(job: ProcessingQueue): Promise<void> {
    // For file-level processing, we might combine all pages
    const pages = await this.getFilePages(job.fileId)

    for (const page of pages) {
      if (page.status === "pending") {
        await this.addToQueue(job.sessionId, job.fileId, page.id, job.priority)
      }
    }
  }

  private static async callGeminiAPI(
    imageUrl: string,
    sessionId: string,
  ): Promise<{
    extractedText: string
    markdown: string
    confidence: number
    tokensUsed?: number
  }> {
    try {
      const response = await fetch("/api/ai/process-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageUrl,
          sessionId,
        }),
      })

      if (!response.ok) {
        throw new Error(`Gemini API call failed: ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error("Gemini API error:", error)
      throw error
    }
  }

  private static async getPageData(pageId: string): Promise<PageExtraction | null> {
    // In production, this would query the database
    // For now, return mock data
    return {
      id: pageId,
      fileId: "mock-file-id",
      sessionId: "mock-session-id",
      pageNumber: 1,
      originalOrder: 0,
      imageUrl: "mock-image-url",
      status: "processing",
    }
  }

  private static async getFilePages(fileId: string): Promise<PageExtraction[]> {
    // Mock implementation
    return []
  }

  private static async saveProcessingResult(result: AIProcessingResult): Promise<void> {
    // In production, save to database
    console.log("Saving processing result:", result.id)
  }

  private static async updatePageStatus(pageId: string, status: PageExtraction["status"]): Promise<void> {
    // In production, update database
    console.log(`Updating page ${pageId} status to ${status}`)
  }

  static getQueueStatus(): {
    queued: number
    processing: number
    completed: number
    failed: number
  } {
    const queued = this.queue.filter((job) => job.status === "queued").length
    const processing = this.queue.filter((job) => job.status === "processing").length
    const completed = this.queue.filter((job) => job.status === "completed").length
    const failed = this.queue.filter((job) => job.status === "failed").length

    return { queued, processing, completed, failed }
  }

  static async clearCompletedJobs(): Promise<void> {
    this.queue = this.queue.filter((job) => job.status !== "completed" && job.status !== "failed")
  }

  static async cancelJob(jobId: string): Promise<boolean> {
    const job = this.queue.find((j) => j.id === jobId)
    if (!job || job.status === "processing") {
      return false
    }

    job.status = "failed"
    job.errorMessage = "Cancelled by user"
    return true
  }
}
