"use client"

import { Loader2, CheckCircle, AlertCircle } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"

interface ProcessingStageProps {
  stage: "uploading" | "processing" | "completed" | "error"
  progress: number
  message: string
  files?: Array<{
    name: string
    status: "pending" | "uploading" | "processing" | "completed" | "error"
  }>
}

export function ProcessingStage({ stage, progress, message, files = [] }: ProcessingStageProps) {
  const getStageIcon = () => {
    switch (stage) {
      case "uploading":
      case "processing":
        return <Loader2 className="h-8 w-8 text-blue-600 animate-spin" />
      case "completed":
        return <CheckCircle className="h-8 w-8 text-green-600" />
      case "error":
        return <AlertCircle className="h-8 w-8 text-red-600" />
      default:
        return <Loader2 className="h-8 w-8 text-gray-400 animate-spin" />
    }
  }

  const getStageColor = () => {
    switch (stage) {
      case "uploading":
        return "text-blue-600"
      case "processing":
        return "text-purple-600"
      case "completed":
        return "text-green-600"
      case "error":
        return "text-red-600"
      default:
        return "text-gray-600"
    }
  }

  return (
    <Card className="w-full max-w-2xl p-8">
      <div className="text-center space-y-6">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto">
          {getStageIcon()}
        </div>

        <div>
          <h2 className={`text-2xl font-semibold mb-2 ${getStageColor()}`}>
            {stage === "uploading" && "Uploading Files"}
            {stage === "processing" && "Converting Your Notes"}
            {stage === "completed" && "Conversion Complete"}
            {stage === "error" && "Processing Error"}
          </h2>
          <p className="text-gray-600">{message}</p>
        </div>

        {stage !== "error" && (
          <div className="space-y-2">
            <Progress value={progress} className="w-full" />
            <p className="text-sm text-gray-500">{Math.round(progress)}% complete</p>
          </div>
        )}

        {files.length > 0 && (
          <div className="space-y-3 text-left">
            <h3 className="text-sm font-medium text-gray-700 text-center">File Status</h3>
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  {file.status === "pending" && <div className="w-4 h-4 bg-gray-300 rounded-full" />}
                  {file.status === "uploading" && <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />}
                  {file.status === "processing" && <Loader2 className="h-4 w-4 text-purple-500 animate-spin" />}
                  {file.status === "completed" && <CheckCircle className="h-4 w-4 text-green-600" />}
                  {file.status === "error" && <AlertCircle className="h-4 w-4 text-red-500" />}

                  <span className="text-sm font-medium text-gray-900">{file.name}</span>
                </div>

                <span className="text-xs text-gray-500 capitalize">{file.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  )
}
