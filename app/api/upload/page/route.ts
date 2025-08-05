import { type NextRequest, NextResponse } from "next/server"
import { put } from "@vercel/blob"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const sessionId = formData.get("sessionId") as string

    if (!file || !sessionId) {
      return NextResponse.json({ error: "Missing file or session ID" }, { status: 400 })
    }

    // Upload page image with session-based naming
    const fileName = `${sessionId}/pages/${Date.now()}-${file.name}`
    const blob = await put(fileName, file, {
      access: "public",
      addRandomSuffix: false,
    })

    return NextResponse.json({ blobUrl: blob.url })
  } catch (error) {
    console.error("Page upload error:", error)
    return NextResponse.json({ error: "Page upload failed" }, { status: 500 })
  }
}
