import { type NextRequest, NextResponse } from "next/server"
import { AIService } from "@/lib/services/AIService"
import { ContentValidator } from "@/lib/services/ContentValidator"
import { PerformanceMonitor } from "@/lib/services/PerformanceMonitor"

export async function POST(request: NextRequest) {
  try {
    const { sessionId, items } = await request.json()

    if (!sessionId || !items || !Array.isArray(items)) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 })
    }

    console.log(`Starting batch processing for session ${sessionId} with ${items.length} items`)

    // Start performance monitoring
    PerformanceMonitor.startSession(sessionId)

    // Process batch
    const results = await AIService.processBatch(items)

    // Validate all results
    const validatedResults = await Promise.all(
      results.map(async (result) => {
        const validation = await ContentValidator.validateProcessingResult({
          originalText: result.originalText,
          markdownOutput: result.markdownOutput,
          confidence: result.confidence,
        })

        // Record metrics for each item
        PerformanceMonitor.recordProcessing(sessionId, {
          success: validation.isValid,
          processingTime: result.processingTime,
          tokensUsed: result.metadata.tokensUsed,
          qualityScore: result.confidence,
        })

        return {
          ...result,
          validation: {
            isValid: validation.isValid,
            quality: validation.quality,
            issues: validation.issues,
            suggestions: validation.suggestions,
          },
          // Use corrected content if available
          markdownOutput: validation.correctedContent || result.markdownOutput,
        }
      }),
    )

    // Complete session metrics
    const sessionMetrics = PerformanceMonitor.completeSession(sessionId)

    // Combine all results into final markdown
    const combinedMarkdown = this.combineResults(validatedResults)

    return NextResponse.json({
      success: true,
      results: validatedResults,
      combinedMarkdown,
      metrics: sessionMetrics,
      summary: {
        totalItems: items.length,
        successful: validatedResults.filter((r) => r.validation.isValid).length,
        failed: validatedResults.filter((r) => !r.validation.isValid).length,
        averageQuality: validatedResults.reduce((sum, r) => sum + r.confidence, 0) / validatedResults.length,
        totalTokens: validatedResults.reduce((sum, r) => sum + r.metadata.tokensUsed, 0),
      },
    })
  } catch (error) {
    console.error("Batch processing error:", error)
    return NextResponse.json(
      {
        error: "Batch processing failed",
        details: error.message,
      },
      { status: 500 },
    )
  }
}

function combineResults(results: any[]): string {
  let combinedMarkdown = "# Converted Documents\n\n"

  // Group by file
  const fileGroups = new Map<string, any[]>()

  for (const result of results) {
    if (!fileGroups.has(result.fileId)) {
      fileGroups.set(result.fileId, [])
    }
    fileGroups.get(result.fileId)!.push(result)
  }

  // Process each file
  for (const [fileId, fileResults] of fileGroups.entries()) {
    // Sort by page number if available
    fileResults.sort((a, b) => {
      if (a.pageId && b.pageId) {
        const pageA = Number.parseInt(a.pageId.split("-").pop() || "0")
        const pageB = Number.parseInt(b.pageId.split("-").pop() || "0")
        return pageA - pageB
      }
      return 0
    })

    // Add file header
    const fileName = fileResults[0]?.fileName || `File ${fileId}`
    combinedMarkdown += `## ${fileName}\n\n`

    // Add content from each page/result
    for (const result of fileResults) {
      if (result.markdownOutput && result.markdownOutput.trim()) {
        combinedMarkdown += result.markdownOutput + "\n\n"
      }
    }

    combinedMarkdown += "---\n\n"
  }

  return combinedMarkdown
}
