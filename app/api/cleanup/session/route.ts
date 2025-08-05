import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"

export async function DELETE(request: NextRequest) {
  try {
    const { sessionId } = await request.json()

    if (!sessionId) {
      return NextResponse.json({ error: "Session ID is required" }, { status: 400 })
    }

    sessionStore.deleteSession(sessionId)

    return NextResponse.json({ message: "Session cleaned up successfully" })
  } catch (error) {
    console.error("Session cleanup error:", error)
    return NextResponse.json({ error: "Failed to cleanup session" }, { status: 500 })
  }
}
