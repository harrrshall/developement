import { PDFDocument } from "pdf-lib"
import type { PageExtraction, FileUpload } from "@/lib/types/upload"

export class PDFProcessingService {
  private static readonly OPTIMAL_DPI = 300
  private static readonly MAX_DIMENSION = 2048
  private static readonly JPEG_QUALITY = 0.85

  static async extractPages(file: FileUpload): Promise<PageExtraction[]> {
    try {
      console.log(`Starting PDF page extraction for file: ${file.fileName}`)

      // Fetch PDF from blob storage
      const response = await fetch(file.blobUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch PDF: ${response.statusText}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      const pdfDoc = await PDFDocument.load(arrayBuffer)
      const pageCount = pdfDoc.getPageCount()

      console.log(`PDF has ${pageCount} pages`)

      const pageExtractions: PageExtraction[] = []

      // Process pages in batches to manage memory
      const batchSize = 3
      for (let i = 0; i < pageCount; i += batchSize) {
        const batchEnd = Math.min(i + batchSize, pageCount)
        const batchPromises = []

        for (let pageIndex = i; pageIndex < batchEnd; pageIndex++) {
          batchPromises.push(this.extractSinglePage(pdfDoc, pageIndex, file, pageIndex + 1))
        }

        const batchResults = await Promise.allSettled(batchPromises)

        batchResults.forEach((result, batchIndex) => {
          if (result.status === "fulfilled") {
            pageExtractions.push(result.value)
          } else {
            console.error(`Failed to extract page ${i + batchIndex + 1}:`, result.reason)
            // Create error page extraction
            pageExtractions.push({
              id: crypto.randomUUID(),
              fileId: file.id,
              sessionId: file.sessionId,
              pageNumber: i + batchIndex + 1,
              originalOrder: i + batchIndex,
              imageUrl: "",
              status: "error",
            })
          }
        })

        // Memory cleanup between batches
        if (global.gc) {
          global.gc()
        }
      }

      return pageExtractions.sort((a, b) => a.originalOrder - b.originalOrder)
    } catch (error) {
      console.error("PDF processing error:", error)
      throw new Error(`Failed to process PDF: ${error.message}`)
    }
  }

  private static async extractSinglePage(
    pdfDoc: PDFDocument,
    pageIndex: number,
    file: FileUpload,
    pageNumber: number,
  ): Promise<PageExtraction> {
    try {
      // Create a new PDF with just this page
      const singlePagePdf = await PDFDocument.create()
      const [copiedPage] = await singlePagePdf.copyPages(pdfDoc, [pageIndex])
      singlePagePdf.addPage(copiedPage)

      // Get page dimensions
      const page = pdfDoc.getPage(pageIndex)
      const { width, height } = page.getSize()

      // Convert to image
      const imageBlob = await this.convertPageToImage(singlePagePdf, width, height)

      // Upload image to blob storage
      const imageUrl = await this.uploadPageImage(imageBlob, file.sessionId, pageNumber)

      return {
        id: crypto.randomUUID(),
        fileId: file.id,
        sessionId: file.sessionId,
        pageNumber,
        originalOrder: pageIndex,
        imageUrl,
        status: "pending",
      }
    } catch (error) {
      console.error(`Error extracting page ${pageNumber}:`, error)
      throw error
    }
  }

  private static async convertPageToImage(
    pdfDoc: PDFDocument,
    originalWidth: number,
    originalHeight: number,
  ): Promise<Blob> {
    try {
      // Calculate optimal dimensions
      const scale = this.calculateOptimalScale(originalWidth, originalHeight)
      const targetWidth = Math.round(originalWidth * scale)
      const targetHeight = Math.round(originalHeight * scale)

      // For browser environment, we'll use a different approach
      // In a real implementation, you might use pdf2pic or similar
      const pdfBytes = await pdfDoc.save()

      // Create a canvas to render the PDF page
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")!

      canvas.width = targetWidth
      canvas.height = targetHeight

      // This is a simplified approach - in production you'd use pdf.js or similar
      // For now, we'll create a placeholder image
      ctx.fillStyle = "#ffffff"
      ctx.fillRect(0, 0, targetWidth, targetHeight)
      ctx.fillStyle = "#000000"
      ctx.font = "16px Arial"
      ctx.fillText("PDF Page Content", 50, 50)

      return new Promise((resolve) => {
        canvas.toBlob(
          (blob) => {
            resolve(blob!)
          },
          "image/jpeg",
          this.JPEG_QUALITY,
        )
      })
    } catch (error) {
      console.error("PDF to image conversion error:", error)
      throw error
    }
  }

  private static calculateOptimalScale(width: number, height: number): number {
    const maxDimension = Math.max(width, height)
    if (maxDimension <= this.MAX_DIMENSION) {
      return 1
    }
    return this.MAX_DIMENSION / maxDimension
  }

  private static async uploadPageImage(imageBlob: Blob, sessionId: string, pageNumber: number): Promise<string> {
    try {
      const formData = new FormData()
      formData.append("file", imageBlob, `page-${pageNumber}.jpg`)
      formData.append("sessionId", sessionId)

      const response = await fetch("/api/upload/page", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        throw new Error(`Failed to upload page image: ${response.statusText}`)
      }

      const { blobUrl } = await response.json()
      return blobUrl
    } catch (error) {
      console.error("Page image upload error:", error)
      throw error
    }
  }

  static async optimizeImageForGemini(imageUrl: string): Promise<{
    optimizedUrl: string
    metadata: {
      originalSize: number
      optimizedSize: number
      dimensions: { width: number; height: number }
    }
  }> {
    try {
      // Fetch the image
      const response = await fetch(imageUrl)
      const arrayBuffer = await response.arrayBuffer()

      // Create image element for processing
      const img = new Image()
      const canvas = document.createElement("canvas")
      const ctx = canvas.getContext("2d")!

      return new Promise((resolve, reject) => {
        img.onload = async () => {
          try {
            // Calculate optimal dimensions for Gemini API
            const { width, height } = this.calculateGeminiOptimalSize(img.width, img.height)

            canvas.width = width
            canvas.height = height

            // Draw and optimize
            ctx.drawImage(img, 0, 0, width, height)

            // Convert to optimized blob
            canvas.toBlob(
              async (blob) => {
                if (!blob) {
                  reject(new Error("Failed to create optimized image"))
                  return
                }

                // Upload optimized image
                const formData = new FormData()
                formData.append("file", blob, "optimized.jpg")

                const uploadResponse = await fetch("/api/upload/optimized", {
                  method: "POST",
                  body: formData,
                })

                const { blobUrl } = await uploadResponse.json()

                resolve({
                  optimizedUrl: blobUrl,
                  metadata: {
                    originalSize: arrayBuffer.byteLength,
                    optimizedSize: blob.size,
                    dimensions: { width, height },
                  },
                })
              },
              "image/jpeg",
              0.9,
            )
          } catch (error) {
            reject(error)
          }
        }

        img.onerror = reject
        img.src = URL.createObjectURL(new Blob([arrayBuffer]))
      })
    } catch (error) {
      console.error("Image optimization error:", error)
      throw error
    }
  }

  private static calculateGeminiOptimalSize(
    width: number,
    height: number,
  ): {
    width: number
    height: number
  } {
    // Gemini works best with images between 512-2048 pixels
    const minSize = 512
    const maxSize = 2048
    const aspectRatio = width / height

    let targetWidth = width
    let targetHeight = height

    // Scale up if too small
    if (Math.max(width, height) < minSize) {
      if (width > height) {
        targetWidth = minSize
        targetHeight = minSize / aspectRatio
      } else {
        targetHeight = minSize
        targetWidth = minSize * aspectRatio
      }
    }

    // Scale down if too large
    if (Math.max(targetWidth, targetHeight) > maxSize) {
      if (targetWidth > targetHeight) {
        targetWidth = maxSize
        targetHeight = maxSize / aspectRatio
      } else {
        targetHeight = maxSize
        targetWidth = maxSize * aspectRatio
      }
    }

    return {
      width: Math.round(targetWidth),
      height: Math.round(targetHeight),
    }
  }
}
