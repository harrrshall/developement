import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    const { sessionId } = params
    console.log(`[SERVER] Getting session status: ${sessionId}`)
    console.log(`[SERVER] Available sessions:`, sessionStore.listSessions())

    const session = sessionStore.getSession(sessionId)
    if (!session) {
      console.log(`[SERVER] Session not found: ${sessionId}`)
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
    }

    console.log(`[SERVER] Session found: ${sessionId}, status: ${session.status}`)
    return NextResponse.json({
      sessionId: session.id,
      status: session.status,
      totalFiles: session.totalFiles,
      processedFiles: session.processedFiles,
      errors: session.errors,
    })
  } catch (error) {
    console.error("Session status error:", error)
    return NextResponse.json({ error: "Failed to get session status" }, { status: 500 })
  }
}
