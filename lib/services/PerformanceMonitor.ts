interface ProcessingMetrics {
  sessionId: string
  totalFiles: number
  totalPages: number
  successfulProcessing: number
  failedProcessing: number
  averageProcessingTime: number
  totalTokensUsed: number
  totalCost: number
  qualityScores: number[]
  startTime: string
  endTime?: string
}

export class PerformanceMonitor {
  private static metrics = new Map<string, ProcessingMetrics>()
  private static readonly TOKEN_COST_PER_1K = 0.00015 // Approximate cost

  static startSession(sessionId: string): void {
    this.metrics.set(sessionId, {
      sessionId,
      totalFiles: 0,
      totalPages: 0,
      successfulProcessing: 0,
      failedProcessing: 0,
      averageProcessingTime: 0,
      totalTokensUsed: 0,
      totalCost: 0,
      qualityScores: [],
      startTime: new Date().toISOString(),
    })
  }

  static recordProcessing(
    sessionId: string,
    result: {
      success: boolean
      processingTime: number
      tokensUsed: number
      qualityScore: number
    },
  ): void {
    const metrics = this.metrics.get(sessionId)
    if (!metrics) return

    if (result.success) {
      metrics.successfulProcessing++
      metrics.qualityScores.push(result.qualityScore)
    } else {
      metrics.failedProcessing++
    }

    metrics.totalTokensUsed += result.tokensUsed
    metrics.totalCost += (result.tokensUsed / 1000) * this.TOKEN_COST_PER_1K

    // Update average processing time
    const totalProcessed = metrics.successfulProcessing + metrics.failedProcessing
    metrics.averageProcessingTime =
      (metrics.averageProcessingTime * (totalProcessed - 1) + result.processingTime) / totalProcessed
  }

  static completeSession(sessionId: string): ProcessingMetrics | null {
    const metrics = this.metrics.get(sessionId)
    if (!metrics) return null

    metrics.endTime = new Date().toISOString()
    return metrics
  }

  static getSessionMetrics(sessionId: string): ProcessingMetrics | null {
    return this.metrics.get(sessionId) || null
  }

  static getAllMetrics(): ProcessingMetrics[] {
    return Array.from(this.metrics.values())
  }

  static getAggregatedStats(): {
    totalSessions: number
    averageSuccessRate: number
    averageQualityScore: number
    averageProcessingTime: number
    totalCost: number
  } {
    const allMetrics = this.getAllMetrics()

    if (allMetrics.length === 0) {
      return {
        totalSessions: 0,
        averageSuccessRate: 0,
        averageQualityScore: 0,
        averageProcessingTime: 0,
        totalCost: 0,
      }
    }

    const totalSuccessful = allMetrics.reduce((sum, m) => sum + m.successfulProcessing, 0)
    const totalFailed = allMetrics.reduce((sum, m) => sum + m.failedProcessing, 0)
    const totalProcessed = totalSuccessful + totalFailed

    const allQualityScores = allMetrics.flatMap((m) => m.qualityScores)
    const averageQuality =
      allQualityScores.length > 0
        ? allQualityScores.reduce((sum, score) => sum + score, 0) / allQualityScores.length
        : 0

    const averageProcessingTime = allMetrics.reduce((sum, m) => sum + m.averageProcessingTime, 0) / allMetrics.length
    const totalCost = allMetrics.reduce((sum, m) => sum + m.totalCost, 0)

    return {
      totalSessions: allMetrics.length,
      averageSuccessRate: totalProcessed > 0 ? totalSuccessful / totalProcessed : 0,
      averageQualityScore: averageQuality,
      averageProcessingTime,
      totalCost,
    }
  }

  static clearOldMetrics(olderThanHours = 24): void {
    const cutoffTime = new Date(Date.now() - olderThanHours * 60 * 60 * 1000)

    for (const [sessionId, metrics] of this.metrics.entries()) {
      const sessionTime = new Date(metrics.startTime)
      if (sessionTime < cutoffTime) {
        this.metrics.delete(sessionId)
      }
    }
  }
}
