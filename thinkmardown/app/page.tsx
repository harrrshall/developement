"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Download, FileText, Eye, EyeOff, Bold, Italic, Code, Link } from "lucide-react"
import { MarkdownRenderer } from "@/components/MarkdownRenderer"

export default function MarkdownEditor() {
  const [markdown, setMarkdown] = useState(`# Engineering Stress Analysis

## Problem Statement

**Given Parameters:**
- Applied Force: $P = 3.5 \\text{ MN} = 3.5 \\times 10^6 \\text{ N}$
- Allowable Stress: $\\sigma = 85 \\text{ MPa}$
- Converting to consistent units: $\\sigma = 85 \\times 10^6 \\text{ N/m}^2$

## Stress-Strain Relationship

The fundamental relationship between stress and strain is given by:

$$\\sigma = E \\varepsilon$$

where:
- $\\sigma$ = stress (Pa)
- $E$ = modulus of elasticity (Pa)  
- $\\varepsilon$ = strain (dimensionless)

## Deformation Analysis

Let $\\delta L$ be the change in length of the structural member.

The deformation can be calculated using:

$$\\delta L = \\frac{PL}{AE}$$

where:
- $P$ = applied load
- $L$ = original length
- $A$ = cross-sectional area
- $E$ = modulus of elasticity

## Cross-Sectional Area Calculation

For a circular cross-section with diameter $D$:

$$A = \\frac{\\pi D^2}{4}$$

## Stress Calculation

The compressive stress is:

$$\\sigma_c = \\frac{P}{A} = \\frac{P}{\\frac{\\pi D^2}{4}} = \\frac{4P}{\\pi D^2}$$

## Unit Conversion Example

Converting stress units from MPa to N/mm²:

$$85 \\text{ MPa} = 85 \\times 10^6 \\text{ Pa} = \\frac{85 \\times 10^6 \\text{ N}}{10^6 \\text{ mm}^2} = 85 \\text{ N/mm}^2$$

## Advanced Examples

**Quadratic Formula:**
$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

**Integration:**
$$\\int_0^{\\infty} e^{-x^2} \\, dx = \\frac{\\sqrt{\\pi}}{2}$$

**Matrix Representation:**
$$\\begin{bmatrix} 
\\sigma_x & \\tau_{xy} \\\\
\\tau_{yx} & \\sigma_y
\\end{bmatrix}$$

**Greek Letters in Engineering:**
- Stress: $\\sigma$ (sigma)
- Strain: $\\varepsilon$ (epsilon)  
- Change: $\\Delta$ (delta)
- Angle: $\\theta$ (theta)
- Density: $\\rho$ (rho)

Start editing to see proper LaTeX rendering!`)

  const [showPreview, setShowPreview] = useState(true)
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false)

  // Auto-save to localStorage
  useEffect(() => {
    const timer = setTimeout(() => {
      localStorage.setItem("markdown-content", markdown)
    }, 1000)
    return () => clearTimeout(timer)
  }, [markdown])

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("markdown-content")
    if (saved) {
      setMarkdown(saved)
    }
  }, [])

  const generatePDF = async () => {
    setIsGeneratingPdf(true)
    try {
      const printWindow = window.open("", "_blank")
      if (printWindow) {
        const htmlContent = `
          <!DOCTYPE html>
          <html>
            <head>
              <title>Document</title>
              <style>
                body {
                  font-family: 'Times New Roman', serif;
                  line-height: 1.6;
                  max-width: 800px;
                  margin: 0 auto;
                  padding: 20px;
                  color: #333;
                }
                h1, h2, h3 { color: #2c3e50; margin-top: 2em; }
                h1 { border-bottom: 2px solid #3498db; padding-bottom: 10px; font-size: 2em; }
                h2 { border-bottom: 1px solid #bdc3c7; padding-bottom: 5px; font-size: 1.5em; }
                h3 { font-size: 1.2em; }
                p { margin: 1em 0; }
                strong { font-weight: bold; }
                em { font-style: italic; }
                code {
                  background-color: #f8f9fa;
                  padding: 2px 4px;
                  border-radius: 3px;
                  font-family: 'Courier New', monospace;
                }
                pre {
                  background-color: #f8f9fa;
                  padding: 15px;
                  border-radius: 5px;
                  overflow-x: auto;
                  border-left: 4px solid #3498db;
                }
                .math-block {
                  text-align: center;
                  margin: 1.5em 0;
                  padding: 1em;
                  font-size: 1.2em;
                  font-family: 'Times New Roman', serif;
                }
                .math-inline {
                  font-family: 'Times New Roman', serif;
                  font-style: italic;
                }
                .fraction {
                  display: inline-block;
                  text-align: center;
                  vertical-align: middle;
                }
                .fraction .numerator {
                  display: block;
                  border-bottom: 1px solid #000;
                  padding-bottom: 2px;
                }
                .fraction .denominator {
                  display: block;
                  padding-top: 2px;
                }
                .sqrt {
                  position: relative;
                }
                .sqrt::before {
                  content: '√';
                  font-size: 1.2em;
                }
                .superscript {
                  vertical-align: super;
                  font-size: 0.8em;
                }
                .subscript {
                  vertical-align: sub;
                  font-size: 0.8em;
                }
                @media print {
                  body { margin: 0; }
                }
              </style>
            </head>
            <body>
              <div id="content"></div>
              <script>
                document.getElementById('content').innerHTML = \`${document.querySelector(".preview-content")?.innerHTML || ""}\`;
              </script>
            </body>
          </html>
        `
        printWindow.document.write(htmlContent)
        printWindow.document.close()

        setTimeout(() => {
          printWindow.print()
          printWindow.close()
        }, 1000)
      }
    } catch (error) {
      console.error("Error generating PDF:", error)
      alert("Error generating PDF. Please try again.")
    } finally {
      setIsGeneratingPdf(false)
    }
  }

  const downloadMarkdown = () => {
    const blob = new Blob([markdown], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "document.md"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const insertText = (before: string, after = "") => {
    const textarea = document.querySelector("textarea") as HTMLTextAreaElement
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selectedText = textarea.value.substring(start, end)
    const newText = before + selectedText + after
    const newValue = textarea.value.substring(0, start) + newText + textarea.value.substring(end)

    setMarkdown(newValue)

    setTimeout(() => {
      textarea.focus()
      textarea.selectionStart = start + before.length
      textarea.selectionEnd = start + before.length + selectedText.length
    }, 0)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-2">
            <FileText className="h-6 w-6 text-blue-600" />
            <h1 className="text-xl font-semibold text-gray-900">Markdown + LaTeX Editor</h1>
          </div>

          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={() => setShowPreview(!showPreview)}>
              {showPreview ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showPreview ? "Hide Preview" : "Show Preview"}
            </Button>

            <Button variant="outline" size="sm" onClick={downloadMarkdown}>
              <FileText className="h-4 w-4 mr-1" />
              Download MD
            </Button>

            <Button size="sm" onClick={generatePDF} disabled={isGeneratingPdf}>
              <Download className="h-4 w-4 mr-1" />
              {isGeneratingPdf ? "Generating..." : "Export PDF"}
            </Button>
          </div>
        </div>
      </header>

      {/* Enhanced Toolbar */}
      <div className="bg-white border-b border-gray-200 px-4 py-2">
        <div className="flex items-center space-x-2 max-w-7xl mx-auto">
          <Button variant="ghost" size="sm" onClick={() => insertText("**", "**")} title="Bold">
            <Bold className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("*", "*")} title="Italic">
            <Italic className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("`", "`")} title="Code">
            <Code className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("[", "](url)")} title="Link">
            <Link className="h-4 w-4" />
          </Button>

          <div className="border-l border-gray-300 h-6 mx-2" />

          <Button variant="ghost" size="sm" onClick={() => insertText("$", "$")} title="Inline Math">
            <span className="text-sm font-mono">$x$</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("$$\n", "\n$$")} title="Block Math">
            <span className="text-sm font-mono">$$</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\frac{", "}{}")} title="Fraction">
            <span className="text-sm font-mono">frac</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\sqrt{", "}")} title="Square Root">
            <span className="text-sm font-mono">√</span>
          </Button>

          <div className="border-l border-gray-300 h-6 mx-2" />

          <Button variant="ghost" size="sm" onClick={() => insertText("\\sigma")} title="Sigma (stress)">
            <span className="text-sm font-mono">σ</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\varepsilon")} title="Epsilon (strain)">
            <span className="text-sm font-mono">ε</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\Delta")} title="Delta (change)">
            <span className="text-sm font-mono">Δ</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\pi")} title="Pi">
            <span className="text-sm font-mono">π</span>
          </Button>

          <div className="border-l border-gray-300 h-6 mx-2" />

          <Button variant="ghost" size="sm" onClick={() => insertText("\\text{", "}")} title="Text in Math">
            <span className="text-sm font-mono">text</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\times")} title="Multiply">
            <span className="text-sm font-mono">×</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => insertText("\\pm")} title="Plus/Minus">
            <span className="text-sm font-mono">±</span>
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex max-w-7xl mx-auto">
        {/* Editor Panel */}
        <div className={`${showPreview ? "w-1/2" : "w-full"} p-4`}>
          <Card className="h-[calc(100vh-180px)]">
            <div className="p-4 border-b">
              <h2 className="font-medium text-gray-900">Editor</h2>
            </div>
            <div className="p-4 h-full">
              <Textarea
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                placeholder="Start writing your markdown with LaTeX equations..."
                className="w-full h-[calc(100%-60px)] resize-none font-mono text-sm border-0 focus:ring-0 focus:outline-none"
                style={{ minHeight: "calc(100vh - 260px)" }}
              />
            </div>
          </Card>
        </div>

        {/* Preview Panel */}
        {showPreview && (
          <div className="w-1/2 p-4 border-l border-gray-200">
            <Card className="h-[calc(100vh-180px)]">
              <div className="p-4 border-b">
                <h2 className="font-medium text-gray-900">Live Preview</h2>
              </div>
              <div className="p-6 h-full overflow-y-auto">
                <div className="preview-content">
                  <MarkdownRenderer content={markdown} />
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
