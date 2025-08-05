export class ContentValidator {
  private static readonly QUALITY_THRESHOLDS = {
    MIN_CONFIDENCE: 0.7,
    MIN_CONTENT_LENGTH: 10,
    MAX_ERROR_RATE: 0.1,
  }

  static async validateProcessingResult(result: {
    originalText: string
    markdownOutput: string
    confidence: number
  }): Promise<{
    isValid: boolean
    quality: "excellent" | "good" | "fair" | "poor"
    issues: string[]
    suggestions: string[]
    correctedContent?: string
  }> {
    const issues: string[] = []
    const suggestions: string[] = []
    let quality: "excellent" | "good" | "fair" | "poor" = "excellent"

    // Confidence check
    if (result.confidence < this.QUALITY_THRESHOLDS.MIN_CONFIDENCE) {
      issues.push(`Low confidence score: ${result.confidence.toFixed(2)}`)
      quality = "poor"
    }

    // Content length check
    if (result.markdownOutput.length < this.QUALITY_THRESHOLDS.MIN_CONTENT_LENGTH) {
      issues.push("Content too short - possible extraction failure")
      quality = "poor"
    }

    // Markdown syntax validation
    const markdownIssues = this.validateMarkdownSyntax(result.markdownOutput)
    issues.push(...markdownIssues)

    // LaTeX validation
    const latexIssues = this.validateLatexContent(result.markdownOutput)
    issues.push(...latexIssues)

    // Structure analysis
    const structureAnalysis = this.analyzeContentStructure(result.markdownOutput)
    suggestions.push(...structureAnalysis.suggestions)

    // Determine overall quality
    if (issues.length === 0 && result.confidence > 0.9) {
      quality = "excellent"
    } else if (issues.length <= 2 && result.confidence > 0.8) {
      quality = "good"
    } else if (issues.length <= 4 && result.confidence > 0.6) {
      quality = "fair"
    } else {
      quality = "poor"
    }

    // Generate corrected content if needed
    let correctedContent: string | undefined
    if (quality === "fair" || quality === "poor") {
      correctedContent = await this.generateCorrectedContent(result.markdownOutput, issues)
    }

    return {
      isValid: quality !== "poor",
      quality,
      issues,
      suggestions,
      correctedContent,
    }
  }

  private static validateMarkdownSyntax(content: string): string[] {
    const issues: string[] = []

    // Check for unmatched brackets
    const brackets = { "[": 0, "]": 0, "(": 0, ")": 0 }
    for (const char of content) {
      if (char in brackets) {
        brackets[char as keyof typeof brackets]++
      }
    }

    if (brackets["["] !== brackets["]"]) {
      issues.push("Unmatched square brackets in Markdown")
    }

    if (brackets["("] !== brackets[")"]) {
      issues.push("Unmatched parentheses in Markdown")
    }

    // Check for malformed links
    const malformedLinks = content.match(/\[[^\]]*\]\([^)]*$/g)
    if (malformedLinks) {
      issues.push("Malformed Markdown links detected")
    }

    // Check for incomplete code blocks
    const codeBlocks = content.match(/```/g)
    if (codeBlocks && codeBlocks.length % 2 !== 0) {
      issues.push("Incomplete code blocks detected")
    }

    return issues
  }

  private static validateLatexContent(content: string): string[] {
    const issues: string[] = []

    // Extract all LaTeX expressions
    const blockMath = content.match(/\$\$[\s\S]*?\$\$/g) || []
    const inlineMath = content.match(/\$[^$\n]+\$/g) || []

    // Validate block math
    for (const math of blockMath) {
      const cleaned = math.replace(/\$+/g, "")
      if (!this.isValidLatex(cleaned)) {
        issues.push(`Invalid LaTeX block: ${math.substring(0, 50)}...`)
      }
    }

    // Validate inline math
    for (const math of inlineMath) {
      const cleaned = math.replace(/\$+/g, "")
      if (!this.isValidLatex(cleaned)) {
        issues.push(`Invalid inline LaTeX: ${math}`)
      }
    }

    // Check for common LaTeX errors
    if (content.includes("\\frac{}")) {
      issues.push("Empty fraction numerator or denominator")
    }

    if (content.includes("\\sqrt{}")) {
      issues.push("Empty square root")
    }

    return issues
  }

  private static isValidLatex(latex: string): boolean {
    try {
      // Check balanced braces
      let braceCount = 0
      for (const char of latex) {
        if (char === "{") braceCount++
        if (char === "}") braceCount--
        if (braceCount < 0) return false
      }

      if (braceCount !== 0) return false

      // Check for valid command structure
      const commands = latex.match(/\\[a-zA-Z]+/g) || []
      const validCommands = [
        "frac",
        "sqrt",
        "sum",
        "int",
        "prod",
        "lim",
        "sin",
        "cos",
        "tan",
        "log",
        "ln",
        "exp",
        "alpha",
        "beta",
        "gamma",
        "delta",
        "epsilon",
        "varepsilon",
        "zeta",
        "eta",
        "theta",
        "iota",
        "kappa",
        "lambda",
        "mu",
        "nu",
        "xi",
        "pi",
        "rho",
        "sigma",
        "tau",
        "upsilon",
        "phi",
        "chi",
        "psi",
        "omega",
        "times",
        "div",
        "pm",
        "mp",
        "neq",
        "leq",
        "geq",
        "approx",
        "equiv",
        "infty",
        "partial",
        "nabla",
        "text",
        "mathrm",
        "mathbf",
        "mathit",
        "left",
        "right",
      ]

      for (const command of commands) {
        const cmd = command.substring(1) // Remove backslash
        if (cmd.length > 1 && !validCommands.includes(cmd)) {
          // Unknown command - might be valid, don't fail validation
          console.warn(`Unknown LaTeX command: ${command}`)
        }
      }

      return true
    } catch (error) {
      return false
    }
  }

  private static analyzeContentStructure(content: string): {
    suggestions: string[]
  } {
    const suggestions: string[] = []

    // Check for headers
    const headers = content.match(/^#+\s/gm) || []
    if (headers.length === 0 && content.length > 200) {
      suggestions.push("Consider adding headers to improve document structure")
    }

    // Check for lists
    const lists = content.match(/^[-*+]\s|^\d+\.\s/gm) || []
    const potentialLists = content.match(/^.{1,50}:$/gm) || []
    if (potentialLists.length > 2 && lists.length === 0) {
      suggestions.push("Content may benefit from list formatting")
    }

    // Check for emphasis
    const bold = content.match(/\*\*[^*]+\*\*/g) || []
    const italic = content.match(/\*[^*]+\*/g) || []
    if (bold.length === 0 && italic.length === 0 && content.length > 300) {
      suggestions.push("Consider adding emphasis to important terms")
    }

    // Check for mathematical content organization
    const mathBlocks = content.match(/\$\$[\s\S]*?\$\$/g) || []
    if (mathBlocks.length > 3) {
      suggestions.push("Consider grouping related equations under appropriate headers")
    }

    return { suggestions }
  }

  private static async generateCorrectedContent(content: string, issues: string[]): Promise<string> {
    // Simple corrections for common issues
    let corrected = content

    // Fix common LaTeX issues
    corrected = corrected.replace(/\$\$\s*\$\$/g, "") // Remove empty math blocks
    corrected = corrected.replace(/\$\s*\$/g, "") // Remove empty inline math
    corrected = corrected.replace(/\\frac\{\}/g, "\\frac{1}") // Fix empty fractions
    corrected = corrected.replace(/\\sqrt\{\}/g, "\\sqrt{x}") // Fix empty roots

    // Fix Markdown issues
    corrected = corrected.replace(/\[([^\]]*)\]$$$$/g, "[$1](#)") // Fix empty links
    corrected = corrected.replace(/```\s*```/g, "") // Remove empty code blocks

    // Clean up extra whitespace
    corrected = corrected.replace(/\n{3,}/g, "\n\n") // Max 2 consecutive newlines
    corrected = corrected.trim()

    return corrected
  }

  static async crossValidateWithOriginal(
    originalImageUrl: string,
    extractedContent: string,
  ): Promise<{
    similarity: number
    missingElements: string[]
    extraElements: string[]
  }> {
    // This would ideally use computer vision to compare
    // For now, we'll do basic content analysis

    const missingElements: string[] = []
    const extraElements: string[] = []

    // Check for mathematical expressions
    const mathCount = (extractedContent.match(/\$[\s\S]*?\$/g) || []).length
    if (mathCount === 0 && extractedContent.length > 100) {
      missingElements.push("No mathematical expressions found - check if any were missed")
    }

    // Check for structure elements
    const headerCount = (extractedContent.match(/^#+\s/gm) || []).length
    const listCount = (extractedContent.match(/^[-*+]\s|^\d+\.\s/gm) || []).length

    // Estimate similarity based on content characteristics
    let similarity = 0.8 // Base similarity

    if (extractedContent.length < 50) {
      similarity -= 0.3
      missingElements.push("Content appears incomplete")
    }

    if (mathCount > 0) similarity += 0.1
    if (headerCount > 0) similarity += 0.05
    if (listCount > 0) similarity += 0.05

    return {
      similarity: Math.max(0, Math.min(1, similarity)),
      missingElements,
      extraElements,
    }
  }
}
