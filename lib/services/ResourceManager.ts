import type { ResourceUsage } from "@/lib/types/upload"

export class ResourceManager {
  private static readonly MEMORY_LIMIT = 512 * 1024 * 1024 // 512MB
  private static readonly SESSION_TIMEOUT = 24 * 60 * 60 * 1000 // 24 hours
  private static readonly CLEANUP_INTERVAL = 60 * 60 * 1000 // 1 hour

  private static resourceUsage = new Map<string, ResourceUsage>()
  private static cleanupTimer: NodeJS.Timeout | null = null

  static initialize(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
    }

    this.cleanupTimer = setInterval(() => {
      this.performCleanup()
    }, this.CLEANUP_INTERVAL)

    console.log("Resource Manager initialized")
  }

  static trackResourceUsage(sessionId: string, usage: Partial<ResourceUsage>): void {
    const existing = this.resourceUsage.get(sessionId) || {
      sessionId,
      memoryUsed: 0,
      processingTime: 0,
      apiCalls: 0,
      blobStorage: 0,
      timestamp: new Date().toISOString(),
    }

    const updated: ResourceUsage = {
      ...existing,
      ...usage,
      timestamp: new Date().toISOString(),
    }

    this.resourceUsage.set(sessionId, updated)

    // Check if we're approaching limits
    this.checkResourceLimits(sessionId, updated)
  }

  private static checkResourceLimits(sessionId: string, usage: ResourceUsage): void {
    if (usage.memoryUsed > this.MEMORY_LIMIT * 0.8) {
      console.warn(`Session ${sessionId} approaching memory limit: ${usage.memoryUsed} bytes`)
      this.triggerMemoryCleanup(sessionId)
    }

    if (usage.apiCalls > 100) {
      console.warn(`Session ${sessionId} has made ${usage.apiCalls} API calls`)
    }

    if (usage.blobStorage > 100 * 1024 * 1024) {
      // 100MB
      console.warn(`Session ${sessionId} using ${usage.blobStorage} bytes of blob storage`)
    }
  }

  private static async triggerMemoryCleanup(sessionId: string): Promise<void> {
    try {
      console.log(`Triggering memory cleanup for session ${sessionId}`)

      // Clear any cached data for this session
      await this.clearSessionCache(sessionId)

      // Force garbage collection if available
      if (global.gc) {
        global.gc()
      }

      // Update memory usage
      const usage = this.resourceUsage.get(sessionId)
      if (usage) {
        usage.memoryUsed = Math.max(0, usage.memoryUsed * 0.5) // Estimate 50% reduction
        this.resourceUsage.set(sessionId, usage)
      }
    } catch (error) {
      console.error(`Memory cleanup failed for session ${sessionId}:`, error)
    }
  }

  private static async clearSessionCache(sessionId: string): Promise<void> {
    // Clear any in-memory caches for this session
    // This would include processed images, temporary data, etc.
    console.log(`Clearing cache for session ${sessionId}`)
  }

  private static async performCleanup(): Promise<void> {
    console.log("Performing scheduled resource cleanup")

    const now = Date.now()
    const expiredSessions: string[] = []

    // Find expired sessions
    for (const [sessionId, usage] of this.resourceUsage.entries()) {
      const sessionAge = now - new Date(usage.timestamp).getTime()
      if (sessionAge > this.SESSION_TIMEOUT) {
        expiredSessions.push(sessionId)
      }
    }

    // Clean up expired sessions
    for (const sessionId of expiredSessions) {
      await this.cleanupSession(sessionId)
    }

    console.log(`Cleaned up ${expiredSessions.length} expired sessions`)
  }

  private static async cleanupSession(sessionId: string): Promise<void> {
    try {
      console.log(`Cleaning up session ${sessionId}`)

      // Remove from resource tracking
      this.resourceUsage.delete(sessionId)

      // Clean up blob storage
      await this.cleanupSessionBlobs(sessionId)

      // Clear any remaining cache
      await this.clearSessionCache(sessionId)
    } catch (error) {
      console.error(`Session cleanup failed for ${sessionId}:`, error)
    }
  }

  private static async cleanupSessionBlobs(sessionId: string): Promise<void> {
    try {
      const response = await fetch("/api/cleanup/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sessionId }),
      })

      if (!response.ok) {
        throw new Error(`Blob cleanup failed: ${response.statusText}`)
      }

      console.log(`Blob cleanup completed for session ${sessionId}`)
    } catch (error) {
      console.error(`Blob cleanup error for session ${sessionId}:`, error)
    }
  }

  static getResourceUsage(sessionId: string): ResourceUsage | null {
    return this.resourceUsage.get(sessionId) || null
  }

  static getAllResourceUsage(): ResourceUsage[] {
    return Array.from(this.resourceUsage.values())
  }

  static async forceCleanup(sessionId: string): Promise<void> {
    await this.cleanupSession(sessionId)
  }

  static getMemoryUsage(): {
    used: number
    limit: number
    percentage: number
  } {
    const totalUsed = Array.from(this.resourceUsage.values()).reduce((sum, usage) => sum + usage.memoryUsed, 0)

    return {
      used: totalUsed,
      limit: this.MEMORY_LIMIT,
      percentage: (totalUsed / this.MEMORY_LIMIT) * 100,
    }
  }

  static shutdown(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
    console.log("Resource Manager shutdown")
  }
}

// Initialize on module load
if (typeof window === "undefined") {
  // Server-side only
  ResourceManager.initialize()
}
