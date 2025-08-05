import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    const { sessionId } = params
    console.log(`[SERVER] Getting final markdown for session: ${sessionId}`)

    const markdown = sessionStore.getMarkdown(sessionId)
    if (!markdown) {
      return NextResponse.json({ error: "Markdown not found" }, { status: 404 })
    }

    return NextResponse.json({ markdown })
  } catch (error) {
    console.error("Markdown fetch error:", error)
    return NextResponse.json({ error: "Failed to get markdown" }, { status: 500 })
  }
}
