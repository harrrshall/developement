import { type NextRequest, NextResponse } from "next/server"
import { sessionStore } from "@/lib/store/sessionStore"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    const { sessionId } = params

    const results = sessionStore.getResults(sessionId)
    return NextResponse.json({ results })
  } catch (error) {
    console.error("Results fetch error:", error)
    return NextResponse.json({ error: "Failed to get results" }, { status: 500 })
  }
}
