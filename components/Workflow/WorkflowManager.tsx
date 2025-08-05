"use client"

import { useState } from "react"
import { ThinknoteLanding } from "@/components/Landing/ThinknoteLanding"
import { PreviewSystem } from "@/components/Preview/PreviewSystem"
import { PreviewService } from "@/lib/services/PreviewService"

type WorkflowState = "landing" | "preview"

export function WorkflowManager() {
  const [currentState, setCurrentState] = useState<WorkflowState>("landing")
  const [sessionId, setSessionId] = useState<string>("")

  const handleContentGenerated = (generatedMarkdown: string, uploadedFiles: any[]) => {
    // Create new preview session
    const newSessionId = crypto.randomUUID()
    const session = PreviewService.createSession(newSessionId)

    // Add files and pages to the session
    uploadedFiles.forEach((uploadedFile, fileIndex) => {
      const file = PreviewService.addFile(newSessionId, {
        id: uploadedFile.id,
        fileName: uploadedFile.file.name,
        fileType: uploadedFile.file.type,
        fileSize: uploadedFile.file.size,
        originalOrder: fileIndex,
      })

      // For demo, create a single page per file
      // In real implementation, this would come from the processing pipeline
      PreviewService.addPage(newSessionId, file.id, {
        id: crypto.randomUUID(),
        pageNumber: 1,
        originalOrder: 0,
        originalImageUrl: uploadedFile.preview,
        extractedText: generatedMarkdown.substring(0, 200) + "...",
        markdownContent: generatedMarkdown,
        confidence: 0.85 + Math.random() * 0.1,
        processingTime: 2000 + Math.random() * 3000,
      })
    })

    setSessionId(newSessionId)
  }

  const handleTransitionToPreview = () => {
    setCurrentState("preview")
  }

  const handleBackToLanding = () => {
    setCurrentState("landing")
    setSessionId("")
  }

  if (currentState === "landing") {
    return (
      <ThinknoteLanding onContentGenerated={handleContentGenerated} onTransitionToEditor={handleTransitionToPreview} />
    )
  }

  return <PreviewSystem sessionId={sessionId} onBack={handleBackToLanding} />
}
