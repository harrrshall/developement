"use client"

import html2pdf from "html2pdf.js"
import ReactMarkdown from "react-markdown"
import remarkMath from "remark-math"
import remarkGfm from "remark-gfm"
import rehypeKatex from "rehype-katex"
import { createRoot } from "react-dom/client"

export class PDFGenerator {
  static async generatePDF(content: string, filename: string) {
    // Create a temporary container for rendering
    const container = document.createElement("div")
    container.style.position = "absolute"
    container.style.left = "-9999px"
    container.style.top = "-9999px"
    container.style.width = "210mm" // A4 width
    document.body.appendChild(container)

    try {
      // Create the PDF content with proper styling
      const pdfContent = (
        <div
          className="pdf-content"
          style={{
            fontFamily: "Georgia, serif",
            fontSize: "12pt",
            lineHeight: "1.6",
            color: "#000",
            maxWidth: "100%",
            padding: "20mm",
            backgroundColor: "#fff",
          }}
        >
          <style>{`
            .pdf-content h1 { font-size: 24pt; margin: 20pt 0 16pt 0; font-weight: bold; }
            .pdf-content h2 { font-size: 20pt; margin: 18pt 0 14pt 0; font-weight: bold; }
            .pdf-content h3 { font-size: 16pt; margin: 16pt 0 12pt 0; font-weight: bold; }
            .pdf-content h4 { font-size: 14pt; margin: 14pt 0 10pt 0; font-weight: bold; }
            .pdf-content p { margin: 0 0 12pt 0; }
            .pdf-content ul, .pdf-content ol { margin: 12pt 0; padding-left: 20pt; }
            .pdf-content li { margin: 4pt 0; }
            .pdf-content blockquote { 
              margin: 12pt 0; 
              padding: 8pt 12pt; 
              border-left: 3pt solid #ccc; 
              background: #f9f9f9; 
            }
            .pdf-content code { 
              font-family: 'Courier New', monospace; 
              background: #f5f5f5; 
              padding: 2pt 4pt; 
              border-radius: 2pt; 
            }
            .pdf-content pre { 
              background: #f5f5f5; 
              padding: 12pt; 
              border-radius: 4pt; 
              overflow-x: auto; 
              margin: 12pt 0; 
            }
            .pdf-content table { 
              width: 100%; 
              border-collapse: collapse; 
              margin: 12pt 0; 
            }
            .pdf-content th, .pdf-content td { 
              border: 1pt solid #ddd; 
              padding: 6pt 8pt; 
              text-align: left; 
            }
            .pdf-content th { 
              background: #f5f5f5; 
              font-weight: bold; 
            }
            .katex { font-size: 1em !important; }
          `}</style>
          <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
            {content}
          </ReactMarkdown>
        </div>
      )

      // Render React content to the container
      const root = createRoot(container)
      await new Promise<void>((resolve) => {
        root.render(pdfContent)
        // Wait for rendering to complete
        setTimeout(resolve, 1000)
      })

      // Configure PDF options
      const options = {
        margin: [10, 10, 10, 10],
        filename: filename,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: {
          scale: 2,
          useCORS: true,
          letterRendering: true,
        },
        jsPDF: {
          unit: "mm",
          format: "a4",
          orientation: "portrait",
        },
      }

      // Generate and download PDF
      await html2pdf().set(options).from(container).save()
    } finally {
      // Clean up
      document.body.removeChild(container)
    }
  }
}
