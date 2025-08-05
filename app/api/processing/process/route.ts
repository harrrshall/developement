import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"
import { AIService } from "@/lib/services/AIService"
import { PDFProcessingService } from "@/lib/services/PDFProcessingService"

export async function POST(request: NextRequest) {
  console.log("Request received at /api/processing/process")
  try {
    const { sessionId, files } = await request.json()
    console.log("Starting processing for session:", sessionId, "with", files.length, "files")

    const session = sessionStore.getSession(sessionId)
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
    }

    // Update session status
    sessionStore.updateSession(sessionId, {
      status: "processing",
      totalFiles: files.length,
      processedFiles: 0,
    })

    // Start processing asynchronously
    processFilesAsync(sessionId, files).catch((error) => {
      console.error("Async processing error:", error)
      sessionStore.updateSession(sessionId, {
        status: "failed",
        errors: [...session.errors, error.message],
      })
    })

    return NextResponse.json({
      message: "Processing started",
      sessionId,
      totalFiles: files.length,
    })
  } catch (error) {
    console.error("Processing start error:", error)
    return NextResponse.json({ error: "Failed to start processing" }, { status: 500 })
  }
}

async function processFilesAsync(sessionId: string, files: any[]) {
  console.log("Starting async processing for session:", sessionId)

  const allResults: any[] = []
  let processedCount = 0

  for (const file of files) {
    try {
      console.log("Processing file:", file.fileName, file.fileType)

      if (file.fileType === "application/pdf") {
        // Process PDF pages
        const pages = await PDFProcessingService.extractPages(file.blobUrl)
        console.log("Extracted", pages.length, "pages from PDF:", file.fileName)

        for (let i = 0; i < pages.length; i++) {
          const page = pages[i]
          const pageResult = await AIService.processImage(page.imageUrl, {
            sessionId,
            fileName: file.fileName,
            fileType: "image/png",
            pageNumber: i + 1,
            originalOrder: file.originalOrder || 0,
          })

          allResults.push(pageResult)
          sessionStore.addResult(pageResult)
        }
      } else {
        // Process single image
        const result = await AIService.processImage(file.blobUrl, {
          sessionId,
          fileName: file.fileName,
          fileType: file.fileType,
          originalOrder: file.originalOrder || 0,
        })

        allResults.push(result)
        sessionStore.addResult(result)
      }

      processedCount++
      sessionStore.updateSession(sessionId, {
        processedFiles: processedCount,
      })

      console.log("Processed file:", file.fileName, `(${processedCount}/${files.length})`)
    } catch (error) {
      console.error("Error processing file:", file.fileName, error)

      // Create error result
      const errorResult = {
        id: crypto.randomUUID(),
        sessionId,
        fileName: file.fileName,
        fileType: file.fileType,
        originalOrder: file.originalOrder || 0,
        status: "failed" as const,
        error: error instanceof Error ? error.message : "Unknown error",
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      allResults.push(errorResult)
      sessionStore.addResult(errorResult)
      processedCount++
    }
  }

  // Combine all results into final markdown
  const successfulResults = allResults.filter((r) => r.status === "completed")
  if (successfulResults.length > 0) {
    const finalMarkdown = successfulResults
      .sort((a, b) => a.originalOrder - b.originalOrder)
      .map((result) => result.markdown)
      .join("\n\n---\n\n")

    sessionStore.setMarkdown(sessionId, finalMarkdown)
    sessionStore.updateSession(sessionId, {
      status: "completed",
      processedFiles: processedCount,
    })
  } else {
    sessionStore.updateSession(sessionId, {
      status: "failed",
      errors: ["No files were successfully processed"],
    })
  }

  console.log("Processing completed for session:", sessionId)
}