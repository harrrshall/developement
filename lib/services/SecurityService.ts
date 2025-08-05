import crypto from "crypto"

export class SecurityService {
  private static readonly MALICIOUS_PATTERNS = [/javascript:/i, /<script/i, /vbscript:/i, /onload=/i, /onerror=/i]

  private static readonly MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB
  private static readonly ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"]

  static async validateFile(file: File): Promise<{
    isValid: boolean
    errors: string[]
    metadata: any
  }> {
    const errors: string[] = []

    // Size validation
    if (file.size > this.MAX_FILE_SIZE) {
      errors.push(
        `File size ${this.formatBytes(file.size)} exceeds maximum allowed size of ${this.formatBytes(this.MAX_FILE_SIZE)}`,
      )
    }

    if (file.size === 0) {
      errors.push("File is empty")
    }

    // MIME type validation
    if (!this.ALLOWED_MIME_TYPES.includes(file.type)) {
      errors.push(`File type ${file.type} is not supported`)
    }

    // File name validation
    if (!this.isValidFileName(file.name)) {
      errors.push("Invalid file name")
    }

    // Content validation
    const contentValidation = await this.validateFileContent(file)
    if (!contentValidation.isValid) {
      errors.push(...contentValidation.errors)
    }

    const metadata = {
      originalName: file.name,
      mimeType: file.type,
      size: file.size,
      checksum: await this.calculateChecksum(file),
      lastModified: file.lastModified,
      validatedAt: new Date().toISOString(),
    }

    return {
      isValid: errors.length === 0,
      errors,
      metadata,
    }
  }

  private static async validateFileContent(file: File): Promise<{
    isValid: boolean
    errors: string[]
  }> {
    const errors: string[] = []

    try {
      // Read file header for magic number validation
      const header = await this.readFileHeader(file, 512)

      if (file.type.startsWith("image/")) {
        if (!this.validateImageHeader(header, file.type)) {
          errors.push("File header doesn't match declared image type")
        }
      } else if (file.type === "application/pdf") {
        if (!this.validatePDFHeader(header)) {
          errors.push("Invalid PDF file structure")
        }
      }

      // Scan for malicious patterns
      const textContent = await this.extractTextContent(file)
      if (this.containsMaliciousContent(textContent)) {
        errors.push("File contains potentially malicious content")
      }
    } catch (error) {
      errors.push("Failed to validate file content")
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  }

  private static async readFileHeader(file: File, bytes: number): Promise<Uint8Array> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const arrayBuffer = reader.result as ArrayBuffer
        resolve(new Uint8Array(arrayBuffer))
      }
      reader.onerror = reject
      reader.readAsArrayBuffer(file.slice(0, bytes))
    })
  }

  private static validateImageHeader(header: Uint8Array, mimeType: string): boolean {
    const signatures: { [key: string]: number[][] } = {
      "image/png": [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
      "image/jpeg": [[0xff, 0xd8, 0xff]],
      "image/webp": [
        [0x52, 0x49, 0x46, 0x46],
        [0x57, 0x45, 0x42, 0x50],
      ],
    }

    const expectedSignatures = signatures[mimeType]
    if (!expectedSignatures) return false

    return expectedSignatures.some((signature) => signature.every((byte, index) => header[index] === byte))
  }

  private static validatePDFHeader(header: Uint8Array): boolean {
    // PDF files start with %PDF-
    const pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2d]
    return pdfSignature.every((byte, index) => header[index] === byte)
  }

  private static async extractTextContent(file: File): Promise<string> {
    if (file.type.startsWith("image/")) {
      return "" // Images don't contain extractable text for security scanning
    }

    if (file.type === "application/pdf") {
      // For PDF, we'll do a basic text extraction for security scanning
      const arrayBuffer = await file.arrayBuffer()
      const text = new TextDecoder().decode(arrayBuffer)
      return text.substring(0, 10000) // Limit text extraction for performance
    }

    return ""
  }

  private static containsMaliciousContent(content: string): boolean {
    return this.MALICIOUS_PATTERNS.some((pattern) => pattern.test(content))
  }

  private static isValidFileName(fileName: string): boolean {
    // Check for path traversal and invalid characters
    const invalidChars = /[<>:"|?*\x00-\x1f]/
    const pathTraversal = /\.\./

    return (
      !invalidChars.test(fileName) && !pathTraversal.test(fileName) && fileName.length > 0 && fileName.length <= 255
    )
  }

  private static async calculateChecksum(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer()
    const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
  }

  private static formatBytes(bytes: number): string {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  static generateSecureSessionId(): string {
    return crypto.randomUUID()
  }

  static isSessionExpired(expiresAt: string): boolean {
    return new Date() > new Date(expiresAt)
  }
}
