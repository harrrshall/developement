import { type NextRequest, NextResponse } from "next/server"
import { PerformanceMonitor } from "@/lib/services/PerformanceMonitor"

export async function GET(request: NextRequest) {
  try {
    const stats = PerformanceMonitor.getAggregatedStats()
    return NextResponse.json(stats)
  } catch (error) {
    console.error("Aggregate metrics error:", error)
    return NextResponse.json({ error: "Failed to get aggregate metrics" }, { status: 500 })
  }
}
