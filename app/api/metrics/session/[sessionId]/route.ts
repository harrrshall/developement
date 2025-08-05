import { type NextRequest, NextResponse } from "next/server"
import { PerformanceMonitor } from "@/lib/services/PerformanceMonitor"

export async function GET(request: NextRequest, { params }: { params: { sessionId: string } }) {
  try {
    const { sessionId } = params

    const metrics = PerformanceMonitor.getSessionMetrics(sessionId)

    if (!metrics) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 })
    }

    return NextResponse.json(metrics)
  } catch (error) {
    console.error("Metrics retrieval error:", error)
    return NextResponse.json({ error: "Failed to get metrics" }, { status: 500 })
  }
}
