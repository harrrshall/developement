"use client"

import { useMemo } from "react"

interface LivePreviewProps {
  content: string
}

// Enhanced LaTeX renderer with improved content separation
class LaTeXRenderer {
  private static greekLetters: { [key: string]: string } = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    epsilon: "ε",
    varepsilon: "ε",
    zeta: "ζ",
    eta: "η",
    theta: "θ",
    iota: "ι",
    kappa: "κ",
    lambda: "λ",
    mu: "μ",
    nu: "ν",
    xi: "ξ",
    omicron: "ο",
    pi: "π",
    rho: "ρ",
    sigma: "σ",
    tau: "τ",
    upsilon: "υ",
    phi: "φ",
    chi: "χ",
    psi: "ψ",
    omega: "ω",
    Alpha: "Α",
    Beta: "Β",
    Gamma: "Γ",
    Delta: "Δ",
    Epsilon: "Ε",
    Zeta: "Ζ",
    Eta: "Η",
    Theta: "Θ",
    Iota: "Ι",
    Kappa: "Κ",
    Lambda: "Λ",
    Mu: "Μ",
    Nu: "Ν",
    Xi: "Ξ",
    Omicron: "Ο",
    Pi: "Π",
    Rho: "Ρ",
    Sigma: "Σ",
    Tau: "Τ",
    Upsilon: "Υ",
    Phi: "Φ",
    Chi: "Χ",
    Psi: "Ψ",
    Omega: "Ω",
  }

  private static symbols: { [key: string]: string } = {
    infty: "∞",
    pm: "±",
    mp: "∓",
    times: "×",
    cdot: "·",
    div: "÷",
    neq: "≠",
    leq: "≤",
    geq: "≥",
    approx: "≈",
    equiv: "≡",
    subset: "⊂",
    supset: "⊃",
    subseteq: "⊆",
    supseteq: "⊇",
    in: "∈",
    notin: "∉",
    cup: "∪",
    cap: "∩",
    emptyset: "∅",
    nabla: "∇",
    partial: "∂",
    sum: "∑",
    prod: "∏",
    int: "∫",
    oint: "∮",
    therefore: "∴",
    because: "∵",
    forall: "∀",
    exists: "∃",
    rightarrow: "→",
    leftarrow: "←",
    leftrightarrow: "↔",
    Rightarrow: "⇒",
    Leftarrow: "⇐",
    Leftrightarrow: "⇔",
  }

  private static functions: string[] = [
    "sin",
    "cos",
    "tan",
    "sec",
    "csc",
    "cot",
    "sinh",
    "cosh",
    "tanh",
    "log",
    "ln",
    "exp",
    "arcsin",
    "arccos",
    "arctan",
    "det",
    "lim",
    "max",
    "min",
  ]

  // Enhanced content preprocessing with better text/math separation
  static preprocessContent(content: string): string {
    let result = content

    // Remove double backslashes (fix escaping issues)
    result = result.replace(/\\\\/g, "\\")

    // Clean HTML entities
    result = result.replace(/&lt;/g, "<")
    result = result.replace(/&gt;/g, ">")
    result = result.replace(/&amp;/g, "&")

    // Fix common text-to-symbol replacements that should be in LaTeX
    result = result.replace(/\bdelta\s+([A-Za-z])/g, "\\delta $1")
    result = result.replace(/\bDelta\s+([A-Za-z])/g, "\\Delta $1")
    result = result.replace(/\bsigma\s+([A-Za-z])/g, "\\sigma $1")
    result = result.replace(/\bepsilon\s+([A-Za-z])/g, "\\varepsilon $1")
    result = result.replace(/\bpi\b/g, "\\pi")
    result = result.replace(/\balpha\s+([A-Za-z])/g, "\\alpha $1")
    result = result.replace(/\bbeta\s+([A-Za-z])/g, "\\beta $1")
    result = result.replace(/\bgamma\s+([A-Za-z])/g, "\\gamma $1")

    // Normalize whitespace around delimiters
    result = result.replace(/\$\$\s+/g, "$$")
    result = result.replace(/\s+\$\$/g, "$$")
    result = result.replace(/\$\s+/g, "$")
    result = result.replace(/\s+\$/g, "$")

    // Fix common LaTeX command spacing
    result = result.replace(/\\text\s*\{/g, "\\text{")
    result = result.replace(/\\frac\s*\{/g, "\\frac{")
    result = result.replace(/\\sqrt\s*\{/g, "\\sqrt{")

    // Add spacing commands for better formatting
    result = result.replace(/\\times/g, " \\times ")
    result = result.replace(/\\pm/g, " \\pm ")
    result = result.replace(/\\approx/g, " \\approx ")
    result = result.replace(/\\cdot/g, " \\cdot ")

    // Clean up multiple spaces
    result = result.replace(/\s+/g, " ")

    return result
  }

  static renderMath(latex: string): string {
    // Preprocess the content first
    let result = this.preprocessContent(latex.trim())

    // Handle nested fractions with better grouping
    let depth = 0
    while (result.includes("\\frac") && depth < 5) {
      result = result.replace(
        /\\frac\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g,
        (match, num, den) => {
          return `<span class="fraction"><span class="numerator">${this.renderMath(num)}</span><span class="denominator">${this.renderMath(den)}</span></span>`
        },
      )
      depth++
    }

    // Handle square roots
    result = result.replace(/\\sqrt\{([^}]*)\}/g, (match, content) => {
      return `<span class="sqrt">${this.renderMath(content)}</span>`
    })

    // Handle superscripts (improved pattern)
    result = result.replace(/\^(\{[^}]*\}|\w+|$$[^)]*$$)/g, (match, content) => {
      const cleanContent = content.replace(/[{}()]/g, "")
      return `<sup class="superscript">${this.renderMath(cleanContent)}</sup>`
    })

    // Handle subscripts (improved pattern)
    result = result.replace(/_(\{[^}]*\}|\w+|$$[^)]*$$)/g, (match, content) => {
      const cleanContent = content.replace(/[{}()]/g, "")
      return `<sub class="subscript">${this.renderMath(cleanContent)}</sub>`
    })

    // Handle text within math
    result = result.replace(/\\text\{([^}]*)\}/g, '<span class="math-text">$1</span>')
    result = result.replace(/\\mathrm\{([^}]*)\}/g, '<span class="math-text">$1</span>')

    // Handle mathematical functions
    this.functions.forEach((func) => {
      result = result.replace(new RegExp(`\\\\${func}\\b`, "g"), `<span class="math-function">${func}</span>`)
    })

    // Handle Greek letters
    Object.entries(this.greekLetters).forEach(([latex, symbol]) => {
      result = result.replace(new RegExp(`\\\\${latex}\\b`, "g"), symbol)
    })

    // Handle symbols with proper spacing
    Object.entries(this.symbols).forEach(([latex, symbol]) => {
      if (["times", "pm", "mp", "approx", "equiv", "neq", "leq", "geq", "cdot"].includes(latex)) {
        result = result.replace(new RegExp(`\\\\${latex}\\b`, "g"), `<span class="math-operator">${symbol}</span>`)
      } else {
        result = result.replace(new RegExp(`\\\\${latex}\\b`, "g"), symbol)
      }
    })

    // Handle parentheses and brackets
    result = result.replace(/\\left\(/g, "(")
    result = result.replace(/\\right\)/g, ")")
    result = result.replace(/\\left\[/g, "[")
    result = result.replace(/\\right\]/g, "]")
    result = result.replace(/\\left\{/g, "{")
    result = result.replace(/\\right\}/g, "}")

    // Handle spacing commands
    result = result.replace(/\\,/g, '<span class="thin-space"></span>')
    result = result.replace(/\\:/g, '<span class="medium-space"></span>')
    result = result.replace(/\\;/g, '<span class="thick-space"></span>')
    result = result.replace(/\\quad/g, '<span class="quad-space"></span>')

    return result
  }
}

// Enhanced Markdown parser with better content structure
class MarkdownParser {
  static parse(markdown: string): string {
    // Enhanced preprocessing for better text/math separation
    let html = this.preprocessMarkdown(markdown)

    // Handle LaTeX equations first (before other processing)
    // Block math $$...$$
    html = html.replace(/\$\$([\s\S]*?)\$\$/g, (match, content) => {
      try {
        const rendered = LaTeXRenderer.renderMath(content)
        return `<div class="math-block">${rendered}</div>`
      } catch (error) {
        console.warn("LaTeX block rendering error:", error)
        return `<div class="math-block math-error">${content}</div>`
      }
    })

    // Inline math $...$
    html = html.replace(/\$([^$\n]*)\$/g, (match, content) => {
      try {
        const rendered = LaTeXRenderer.renderMath(content)
        return `<span class="math-inline">${rendered}</span>`
      } catch (error) {
        console.warn("LaTeX inline rendering error:", error)
        return `<span class="math-inline math-error">${content}</span>`
      }
    })

    // Headers
    html = html.replace(/^### (.*$)/gim, "<h3>$1</h3>")
    html = html.replace(/^## (.*$)/gim, "<h2>$1</h2>")
    html = html.replace(/^# (.*$)/gim, "<h1>$1</h1>")

    // Bold and italic
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    html = html.replace(/\*(.*?)\*/g, "<em>$1</em>")

    // Code blocks
    html = html.replace(/```([\s\S]*?)```/g, "<pre><code>$1</code></pre>")
    html = html.replace(/`([^`]*)`/g, "<code>$1</code>")

    // Links
    html = html.replace(/\[([^\]]*)\]$$([^)]*)$$/g, '<a href="$2" target="_blank">$1</a>')

    // Lists - Fix the regex to properly handle list items
    html = html.replace(/^\* (.+)$/gim, "<li>$1</li>")
    html = html.replace(/^- (.+)$/gim, "<li>$1</li>")

    // Group consecutive list items into ul tags
    html = html.replace(/(<li>[\s\S]*?<\/li>)(?=\s*<li>|$)/g, "<ul>$1</ul>")

    // Paragraphs
    html = html.replace(/\n\n/g, "</p><p>")
    html = "<p>" + html + "</p>"

    // Clean up formatting
    html = this.cleanupHtml(html)

    return html
  }

  private static preprocessMarkdown(content: string): string {
    let result = content

    // Fix common content structure issues
    // Ensure proper separation between text and math
    result = result.replace(/([a-zA-Z])\$\$/g, "$1\n\n$$")
    result = result.replace(/\$\$([a-zA-Z])/g, "$$\n\n$1")

    // Fix mixed text/math issues
    result = result.replace(/Let\s+\$([^$]*)\$\s+be/g, "Let $$$1$$ be")
    result = result.replace(/Also\s+\$([^$]*)\$/g, "Also: $$$$1$$")

    // Ensure equations are properly separated
    result = result.replace(/\$\$([^$]*)\$\$\s*\$\$([^$]*)\$\$/g, "$$$$1$$\n\n$$$$2$$")

    return result
  }

  private static cleanupHtml(html: string): string {
    let result = html

    // Remove empty paragraphs
    result = result.replace(/<p><\/p>/g, "")
    result = result.replace(/<p>(<h[1-6]>)/g, "$1")
    result = result.replace(/(<\/h[1-6]>)<\/p>/g, "$1")
    result = result.replace(/<p>(<div)/g, "$1")
    result = result.replace(/(<\/div>)<\/p>/g, "$1")
    result = result.replace(/<p>(<ul>)/g, "$1")
    result = result.replace(/(<\/ul>)<\/p>/g, "$1")
    result = result.replace(/<p>(<pre>)/g, "$1")
    result = result.replace(/(<\/pre>)<\/p>/g, "$1")

    // Fix spacing around math blocks
    result = result.replace(/<\/p>\s*<div class="math-block">/g, '</p><div class="math-block">')
    result = result.replace(/<\/div>\s*<p>/g, "</div><p>")

    return result
  }
}

export function LivePreview({ content }: LivePreviewProps) {
  const renderedHtml = useMemo(() => {
    try {
      console.log("LivePreview: Rendering content length:", content.length)
      const result = MarkdownParser.parse(content)
      console.log("LivePreview: Parsed HTML length:", result.length)
      return result
    } catch (error) {
      console.error("Markdown parsing error:", error)
      return `<p>Error rendering content. Please check your LaTeX syntax.</p>`
    }
  }, [content])

  return (
    <div className="h-full overflow-auto bg-white">
      <div className="p-6 max-w-none prose prose-lg dark:prose-invert prose-headings:font-bold prose-h1:text-3xl prose-h2:text-2xl prose-h3:text-xl prose-code:bg-gray-100 dark:prose-code:bg-gray-800 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-pre:bg-gray-100 dark:prose-pre:bg-gray-800 prose-blockquote:border-l-4 prose-blockquote:border-blue-500 prose-blockquote:pl-4 prose-table:border-collapse prose-th:border prose-th:border-gray-300 dark:prose-th:border-gray-600 prose-td:border prose-td:border-gray-300 dark:prose-td:border-gray-600 prose-th:bg-gray-50 dark:prose-th:bg-gray-800 prose-th:p-2 prose-td:p-2">
        <div
          className="prose prose-sm max-w-none"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
          style={{
            lineHeight: "1.6",
            color: "#333",
          }}
        />
      </div>
    </div>
  )
}
