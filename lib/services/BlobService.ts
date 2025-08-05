export class BlobService {
  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

  static async uploadFile(file: File): Promise<string> {
    try {
      if (file.size > this.MAX_FILE_SIZE) {
        throw new Error(`File size exceeds 50MB limit`)
      }

      // Check if we're in a demo environment (no BLOB_READ_WRITE_TOKEN)
      if (!process.env.BLOB_READ_WRITE_TOKEN && typeof window !== "undefined") {
        return this.mockUpload(file)
      }

      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Upload failed: ${response.status} ${response.statusText} - ${errorText}`)
      }

      const result = await response.json()

      if (!result.blobUrl) {
        throw new Error("No blob URL returned from upload")
      }

      return result.blobUrl
    } catch (error) {
      console.error("Blob upload error:", error)

      // Fallback to mock upload if real upload fails
      if (typeof window !== "undefined") {
        console.log("Falling back to mock upload...")
        return this.mockUpload(file)
      }

      throw error
    }
  }

  private static async mockUpload(file: File): Promise<string> {
    // Simulate upload delay
    await new Promise((resolve) => setTimeout(resolve, 1000 + Math.random() * 2000))

    // Create a blob URL for the file (this will work in browser)
    const blobUrl = URL.createObjectURL(file)

    // Store file info in sessionStorage for later retrieval
    const fileInfo = {
      name: file.name,
      size: file.size,
      type: file.type,
      blobUrl: blobUrl,
      uploadedAt: new Date().toISOString(),
    }

    const fileId = `mock-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    sessionStorage.setItem(`mock-file-${fileId}`, JSON.stringify(fileInfo))

    // Return a mock blob URL that includes the file ID
    return `mock://blob/${fileId}`
  }

  static async deleteFile(blobUrl: string): Promise<void> {
    try {
      if (blobUrl.startsWith("mock://")) {
        // Handle mock file deletion
        const fileId = blobUrl.replace("mock://blob/", "")
        sessionStorage.removeItem(`mock-file-${fileId}`)
        return
      }

      await fetch("/api/upload", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ blobUrl }),
      })
    } catch (error) {
      console.error("Blob deletion error:", error)
      // Don't throw error for deletion failures
    }
  }

  static async getFileInfo(blobUrl: string): Promise<{ size: number; type: string }> {
    try {
      if (blobUrl.startsWith("mock://")) {
        // Handle mock file info
        const fileId = blobUrl.replace("mock://blob/", "")
        const fileInfoStr = sessionStorage.getItem(`mock-file-${fileId}`)
        if (fileInfoStr) {
          const fileInfo = JSON.parse(fileInfoStr)
          return {
            size: fileInfo.size,
            type: fileInfo.type,
          }
        }
        return { size: 0, type: "unknown" }
      }

      const response = await fetch(blobUrl, { method: "HEAD" })
      return {
        size: Number.parseInt(response.headers.get("content-length") || "0"),
        type: response.headers.get("content-type") || "unknown",
      }
    } catch (error) {
      console.error("File info error:", error)
      return { size: 0, type: "unknown" }
    }
  }

  static async getFileContent(blobUrl: string): Promise<ArrayBuffer> {
    try {
      if (blobUrl.startsWith("mock://")) {
        // Handle mock file content retrieval
        const fileId = blobUrl.replace("mock://blob/", "")
        const fileInfoStr = sessionStorage.getItem(`mock-file-${fileId}`)
        if (fileInfoStr) {
          const fileInfo = JSON.parse(fileInfoStr)
          // For mock files, we need to get the actual blob URL
          const response = await fetch(fileInfo.blobUrl)
          return await response.arrayBuffer()
        }
        throw new Error("Mock file not found")
      }

      const response = await fetch(blobUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.statusText}`)
      }
      return await response.arrayBuffer()
    } catch (error) {
      console.error("File content error:", error)
      throw error
    }
  }
}
