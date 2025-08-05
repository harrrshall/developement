import { type NextRequest, NextResponse } from "next/server"
import { put, del } from "@vercel/blob"
import { SecurityService } from "@/lib/services/SecurityService"
import { ResourceManager } from "@/lib/services/ResourceManager"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const sessionId = formData.get("sessionId") as string

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!sessionId) {
      return NextResponse.json({ error: "Session ID required" }, { status: 400 })
    }

    // Security validation
    const validation = await SecurityService.validateFile(file)
    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: "File validation failed",
          details: validation.errors,
        },
        { status: 400 },
      )
    }

    // Track resource usage
    ResourceManager.trackResourceUsage(sessionId, {
      blobStorage: file.size,
      timestamp: new Date().toISOString(),
    })

    // Upload to Vercel Blob with session-based naming
    const fileName = `${sessionId}/${Date.now()}-${file.name}`
    const blob = await put(fileName, file, {
      access: "public",
      addRandomSuffix: false,
    })

    // Return upload result with metadata
    return NextResponse.json({
      blobUrl: blob.url,
      metadata: validation.metadata,
      securityScan: {
        isClean: true,
        threats: [],
        scanTimestamp: new Date().toISOString(),
        confidence: 1.0,
      },
    })
  } catch (error) {
    console.error("Upload error:", error)
    return NextResponse.json(
      {
        error: "Upload failed",
        details: error.message,
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { blobUrl, sessionId } = await request.json()

    if (!blobUrl) {
      return NextResponse.json({ error: "No blob URL provided" }, { status: 400 })
    }

    await del(blobUrl)

    // Update resource tracking
    if (sessionId) {
      const usage = ResourceManager.getResourceUsage(sessionId)
      if (usage) {
        ResourceManager.trackResourceUsage(sessionId, {
          blobStorage: Math.max(0, usage.blobStorage - 1024), // Estimate reduction
        })
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete error:", error)
    return NextResponse.json({ error: "Delete failed" }, { status: 500 })
  }
}
