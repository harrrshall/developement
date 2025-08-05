import { type NextRequest, NextResponse } from "next/server"
import { AIService } from "@/lib/services/AIService"
import { ContentValidator } from "@/lib/services/ContentValidator"
import { PerformanceMonitor } from "@/lib/services/PerformanceMonitor"
import { ResourceManager } from "@/lib/services/ResourceManager"

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, sessionId, context, expectedContent } = await request.json()

    if (!imageUrl || !sessionId) {
      return NextResponse.json({ error: "Missing required parameters" }, { status: 400 })
    }

    console.log(`Processing image for session ${sessionId}`)

    const startTime = Date.now()

    // Process with AI service - fix the method call to match the correct signature
    const result = await AIService.processImage(imageUrl, {
      sessionId,
      fileName: `image_${Date.now()}`,
      fileType: "image/png",
      originalOrder: 1,
    })

    // Validate the result
    const validation = await ContentValidator.validateProcessingResult({
      originalText: result.markdown || "",
      markdownOutput: result.markdown || "",
      confidence: result.confidence || 0,
    })

    // Cross-validate with original if needed
    let crossValidation = null
    if (validation.quality === "fair" || validation.quality === "poor") {
      crossValidation = await ContentValidator.crossValidateWithOriginal(imageUrl, result.markdown || "")
    }

    // Record performance metrics
    PerformanceMonitor.recordProcessing(sessionId, {
      success: validation.isValid,
      processingTime: Date.now() - startTime,
      tokensUsed: result.processingTime || 0,
      qualityScore: result.confidence || 0,
    })

    // Track resource usage
    ResourceManager.trackResourceUsage(sessionId, {
      apiCalls: 1,
      processingTime: Date.now() - startTime,
    })

    // Prepare response
    const response = {
      ...result,
      validation: {
        isValid: validation.isValid,
        quality: validation.quality,
        issues: validation.issues,
        suggestions: validation.suggestions,
        correctedContent: validation.correctedContent,
      },
      crossValidation,
      processingTime: Date.now() - startTime,
    }

    // Use corrected content if available and better
    if (validation.correctedContent && validation.quality !== "excellent") {
      response.markdown = validation.correctedContent
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error("AI processing error:", error)

    // Record failed processing
    const { sessionId } = await request.json().catch(() => ({}))
    if (sessionId) {
      PerformanceMonitor.recordProcessing(sessionId, {
        success: false,
        processingTime: 0,
        tokensUsed: 0,
        qualityScore: 0,
      })
    }

    return NextResponse.json(
      {
        error: "AI processing failed",
        details: error instanceof Error ? error.message : "Unknown error",
        code: error instanceof Error && 'code' in error ? (error as any).code : "UNKNOWN_ERROR",
      },
      { status: 500 },
    )
  }
}
