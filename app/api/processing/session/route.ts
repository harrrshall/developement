import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"

export async function POST(request: NextRequest) {
  try {
    const { files } = await request.json()

    if (!files || !Array.isArray(files) || files.length === 0) {
      return NextResponse.json({ error: "Files array is required" }, { status: 400 })
    }

    const session = sessionStore.createSession(files)

    return NextResponse.json({
      sessionId: session.id,
      status: session.status,
      totalFiles: session.totalFiles,
    })
  } catch (error) {
    console.error("Session creation error:", error)
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 })
  }
}

export async function GET() {
  try {
    const sessions = sessionStore.listSessions()
    return NextResponse.json({
      sessions,
      count: sessions.length,
    })
  } catch (error) {
    console.error("Session list error:", error)
    return NextResponse.json({ error: "Failed to list sessions" }, { status: 500 })
  }
}
