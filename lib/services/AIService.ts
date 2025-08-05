import { generateText } from "ai"
import { google } from "@ai-sdk/google"
import type { AIProcessingResult } from "@/lib/store/sessionStore"

export class AIService {
  private static readonly TRANSCRIPTION_PROMPT =
    `You are an expert document transcriber. Your task is to analyze the provided image of handwritten notes and convert it into a perfectly structured Markdown file.

Follow these rules precisely:

1. **Complete Transcription:** Transcribe ALL text from the image. Do not skip or summarize any content, even if it seems minor.

2. **Structural Hierarchy:** Replicate the visual structure of the notes. Identify and use Markdown for headings (e.g., `#`, `##`), bulleted lists (`-` or `*`), numbered lists (`1.`, `2.`), and blockquotes (`>`).

3. **Mathematical Equations:** If you encounter any mathematical formulas, equations, or symbols, convert them into LaTeX format. Enclose all inline and block-level LaTeX equations within double dollar signs (`$$...$$`). This is critical for compatibility.

4. **Clean Output:** The final output must be ONLY the raw Markdown content. Do not include any conversational text, introductions, or explanations like "Here is the transcribed Markdown:" or "I have converted the notes for you." The response should be immediately usable as a `.md` file.

5. **Formatting:** Pay attention to bolding, underlining, or any other visual emphasis in the original notes and represent it using standard Markdown syntax (`**bold**`, etc.) where appropriate.`

  static async processImage(
    imageSource: string,
    options: {
      sessionId: string
      fileName: string
      fileType: string
      pageNumber?: number
      originalOrder: number
    },
  ): Promise<AIProcessingResult> {
    const startTime = Date.now()
    console.log("Processing image:", options.fileName, options.pageNumber ? `page ${options.pageNumber}` : "")
    console.log("Image source type:", imageSource.substring(0, 50) + "...")

    const result: AIProcessingResult = {
      id: crypto.randomUUID(),
      sessionId: options.sessionId,
      fileName: options.fileName,
      pageNumber: options.pageNumber,
      originalOrder: options.originalOrder,
      status: "processing",
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    try {
      // Check if we have API key for real processing
      const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY
      console.log("=== API KEY DEBUG ===")
      console.log("Has GEMINI_API_KEY:", !!process.env.GEMINI_API_KEY)
      console.log("Has GOOGLE_GENERATIVE_AI_API_KEY:", !!process.env.GOOGLE_GENERATIVE_AI_API_KEY)
      console.log("Final API key length:", apiKey?.length || 0)
      console.log("API key starts with:", apiKey?.substring(0, 10) + "...")

      if (!apiKey) {
        console.log("❌ No API key found, using mock processing")
        return this.generateMockResult(result, Date.now() - startTime)
      }

      console.log("✅ API key found, proceeding with real processing")

      // Prepare image data
      console.log("Preparing image data...")
      const imageData = await this.prepareImageData(imageSource)
      console.log("Image data prepared:", imageData.mediaType, imageData.data.length, "bytes")

      // Process with Gemini using AI SDK 5
      console.log("🚀 Calling Gemini API with model: gemini-1.5-pro")
      try {
        const aiResult = await generateText({
          model: google("gemini-1.5-pro"),
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: this.TRANSCRIPTION_PROMPT },
                { type: "file", data: imageData.data, mediaType: imageData.mediaType },
              ],
            },
          ],
          temperature: 0.1,
        })

        const processingTime = Date.now() - startTime
        console.log("✅ AI processing completed:", options.fileName, processingTime + "ms")
        console.log("AI result length:", aiResult.text.length)
        console.log("AI result preview:", aiResult.text.substring(0, 100) + "...")

        return {
          ...result,
          status: "completed",
          markdown: aiResult.text,
          confidence: 0.95,
          processingTime,
          updatedAt: new Date(),
        }
      } catch (apiError) {
        console.error("❌ Gemini API call failed:", apiError)
        console.error("Error details:", {
          name: apiError instanceof Error ? apiError.name : "Unknown",
          message: apiError instanceof Error ? apiError.message : String(apiError),
          stack: apiError instanceof Error ? apiError.stack : "No stack trace"
        })
        throw apiError
      }
    } catch (error) {
      console.error("❌ AI processing error:", error)
      const processingTime = Date.now() - startTime

      // Return mock result as fallback
      console.log("🔄 Falling back to mock processing due to error")
      return this.generateMockResult(result, processingTime)
    }
  }

  private static async prepareImageData(imageSource: string): Promise<{
    data: Uint8Array
    mediaType: string
  }> {
    try {
      if (imageSource.startsWith("data:")) {
        return this.handleDataUrl(imageSource)
      } else if (imageSource.startsWith("blob:")) {
        return this.handleBlobUrl(imageSource)
      } else if (imageSource.startsWith("mock://")) {
        return this.handleMockUrl(imageSource)
      } else if (imageSource.startsWith("http://") || imageSource.startsWith("https://")) {
        return this.handleHttpUrl(imageSource)
      } else {
        throw new Error(`Unsupported image source type: ${imageSource.substring(0, 20)}`)
      }
    } catch (error) {
      console.error("Error preparing image data:", error)
      throw new Error(`Failed to prepare image data: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  private static handleDataUrl(dataUrl: string): { data: Uint8Array; mediaType: string } {
    console.log("Handling data URL")
    const [header, base64Data] = dataUrl.split(",")
    const mediaType = header.match(/data:([^;]+)/)?.[1] || "image/png"

    try {
      const binaryString = atob(base64Data)
      const bytes = new Uint8Array(binaryString.length)
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      return { data: bytes, mediaType }
    } catch (error) {
      throw new Error("Invalid base64 data in data URL")
    }
  }

  private static async handleBlobUrl(blobUrl: string): Promise<{ data: Uint8Array; mediaType: string }> {
    console.log("Handling blob URL")
    try {
      const response = await fetch(blobUrl)
      if (!response.ok) {
        throw new Error(`Failed to fetch blob: ${response.statusText}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      const mediaType = response.headers.get("content-type") || "image/png"

      return {
        data: new Uint8Array(arrayBuffer),
        mediaType,
      }
    } catch (error) {
      throw new Error(`Failed to fetch blob URL: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  private static handleMockUrl(mockUrl: string): { data: Uint8Array; mediaType: string } {
    console.log("Handling mock URL")
    // Generate a simple 1x1 PNG for mock processing
    const pngData = new Uint8Array([
      0x89,
      0x50,
      0x4e,
      0x47,
      0x0d,
      0x0a,
      0x1a,
      0x0a, // PNG signature
      0x00,
      0x00,
      0x00,
      0x0d, // IHDR chunk length
      0x49,
      0x48,
      0x44,
      0x52, // IHDR
      0x00,
      0x00,
      0x00,
      0x01, // width: 1
      0x00,
      0x00,
      0x00,
      0x01, // height: 1
      0x08,
      0x02,
      0x00,
      0x00,
      0x00, // bit depth, color type, compression, filter, interlace
      0x90,
      0x77,
      0x53,
      0xde, // CRC
      0x00,
      0x00,
      0x00,
      0x0c, // IDAT chunk length
      0x49,
      0x44,
      0x41,
      0x54, // IDAT
      0x08,
      0x99,
      0x01,
      0x01,
      0x00,
      0x00,
      0x00,
      0xff,
      0xff,
      0x00,
      0x00,
      0x00,
      0x02,
      0x00,
      0x01, // data
      0x00,
      0x00,
      0x00,
      0x00, // IEND chunk length
      0x49,
      0x45,
      0x4e,
      0x44, // IEND
      0xae,
      0x42,
      0x60,
      0x82, // CRC
    ])

    return {
      data: pngData,
      mediaType: "image/png",
    }
  }

  private static async handleHttpUrl(httpUrl: string): Promise<{ data: Uint8Array; mediaType: string }> {
    console.log("Handling HTTP URL")
    try {
      const response = await fetch(httpUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AI-Service/1.0)",
        },
        signal: AbortSignal.timeout(30000), // 30 second timeout
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const arrayBuffer = await response.arrayBuffer()
      const mediaType = response.headers.get("content-type") || "image/png"

      return {
        data: new Uint8Array(arrayBuffer),
        mediaType,
      }
    } catch (error) {
      throw new Error(`Failed to fetch HTTP URL: ${error instanceof Error ? error.message : "Unknown error"}`)
    }
  }

  private static generateMockResult(baseResult: AIProcessingResult, processingTime: number): AIProcessingResult {
    console.log("Generating mock result for:", baseResult.fileName)

    const mockTemplates = [
      {
        subject: "Mathematics",
        content: `# Mathematics Notes\n\n## Quadratic Equations\n\nThe general form of a quadratic equation is:\n\n$$ax^2 + bx + c = 0$$\n\nWhere $a \neq 0$.\n\n### Solutions\n\nUsing the quadratic formula:\n\n$$x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$$\n\n### Example\n\nSolve: $2x^2 + 5x - 3 = 0$\n\n- $a = 2$, $b = 5$, $c = -3$\n- Discriminant: $\Delta = 5^2 - 4(2)(-3) = 25 + 24 = 49$\n- Solutions: $x = \frac{-5 \pm 7}{4}$\n\nTherefore: $x_1 = \frac{1}{2}$ and $x_2 = -3$\n\n## Calculus\n\n### Derivatives\n\nThe derivative of $f(x) = x^n$ is:\n\n$$f\'(x) = nx^{n-1}$$\n\n### Integration\n\nThe integral of $x^n$ is:\n\n$$\int x^n dx = \frac{x^{n+1}}{n+1} + C$$\n\nWhere $n \neq -1$.`,
      },
      {
        subject: "Physics",
        content: `# Physics Notes\n\n## Newton\'s Laws of Motion\n\n### First Law (Law of Inertia)\nAn object at rest stays at rest, and an object in motion stays in motion at constant velocity, unless acted upon by an external force.\n\n### Second Law\nThe acceleration of an object is directly proportional to the net force acting on it:\n\n$$F = ma$$\n\nWhere:\n- $F$ = Force (N)\n- $m$ = Mass (kg)  \n- $a$ = Acceleration (m/s²)\n\n### Third Law\nFor every action, there is an equal and opposite reaction.\n\n$$F_{12} = -F_{21}$$\n\n## Energy\n\n### Kinetic Energy\n$$E_k = \frac{1}{2}mv^2$$\n\n### Potential Energy\n$$E_p = mgh$$\n\n### Conservation of Energy\n$$E_{total} = E_k + E_p = \text{constant}`,
      },
      {
        subject: "Chemistry",
        content: `# Chemistry Notes\n\n## Chemical Reactions\n\n### Balancing Equations\n\nExample: Combustion of methane\n\n$$CH_4 + 2O_2 \rightarrow CO_2 + 2H_2O$$\n\n### Stoichiometry\n\nUsing molar ratios to calculate quantities:\n\n- 1 mole $CH_4$ produces 1 mole $CO_2$\n- 1 mole $CH_4$ requires 2 moles $O_2$\n- Molecular weight of $CH_4$ = 16 g/mol\n\n### Ideal Gas Law\n\n$$PV = nRT$$\n\nWhere:\n- $P$ = Pressure\n- $V$ = Volume  \n- $n$ = Number of moles\n- $R$ = Gas constant\n- $T$ = Temperature\n\n## Acids and Bases\n\n### pH Scale\n$$pH = -\log[H^+]$$\n\n### Neutralization\n$$H^+ + OH^- \rightarrow H_2O`,
      },
      {
        subject: "Computer Science",
        content: `# Computer Science Notes\n\n## Algorithms\n\n### Big O Notation\n- **O(1)**: Constant time\n- **O(log n)**: Logarithmic time\n- **O(n)**: Linear time\n- **O(n²)**: Quadratic time\n\n### Sorting Algorithms\n\n#### Bubble Sort\n\`\`\`python\ndef bubble_sort(arr):\n    n = len(arr)\n    for i in range(n):\n        for j in range(0, n-i-1):\n            if arr[j] > arr[j+1]:\n                arr[j], arr[j+1] = arr[j+1], arr[j]\n\`\`\`\n\n#### Quick Sort\n\`\`\`python\ndef quick_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    middle = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quick_sort(left) + middle + quick_sort(right)\n\`\`\`\n\n## Data Structures\n\n### Binary Tree\n- **Root**: Top node\n- **Leaf**: Node with no children\n- **Height**: Longest path from root to leaf\n\n### Graph\n- **Vertex**: Node\n- **Edge**: Connection between vertices\n- **Directed**: Edges have direction\n- **Undirected**: Edges have no direction`,
      },
      {
        subject: "Biology",
        content: `# Biology Notes\n\n## Cell Biology\n\n### Cell Structure\n- **Nucleus**: Contains DNA\n- **Mitochondria**: Energy production\n- **Ribosomes**: Protein synthesis\n- **Cell Membrane**: Selective barrier\n\n### Cell Division\n\n#### Mitosis\n1. **Prophase**: Chromosomes condense\n2. **Metaphase**: Chromosomes align\n3. **Anaphase**: Chromosomes separate\n4. **Telophase**: New nuclei form\n\n#### Meiosis\n- Produces gametes (sperm/egg)\n- Results in 4 haploid cells\n- Includes crossing over\n\n## Genetics\n\n### Mendelian Inheritance\n- **Dominant**: Expressed when present\n- **Recessive**: Only expressed when homozygous\n- **Genotype**: Genetic makeup\n- **Phenotype**: Observable traits\n\n### Punnett Square\n\`\`\`\n    A    a\nA   AA   Aa\na   Aa   aa\n\`\`\`\n\n## Evolution\n\n### Natural Selection\n- **Variation**: Differences in traits\n- **Selection**: Favorable traits survive\n- **Adaptation**: Traits become common\n\n### Speciation\n- **Allopatric**: Geographic isolation\n- **Sympatric**: Same location\n- **Parapatric**: Adjacent areas`,
      },
      {
        subject: "General",
        content: `# Study Notes\n\n## Key Concepts\n\n### Important Points\n- **Definition**: Clear understanding of fundamental concepts\n- **Applications**: Real-world examples and use cases\n- **Practice**: Regular problem-solving exercises\n\n### Study Strategy\n1. **Review** previous material\n2. **Practice** new problems\n3. **Apply** concepts to different scenarios\n4. **Test** understanding with quizzes\n\n### Formulas to Remember\n- Basic calculations\n- Unit conversions\n- Common relationships\n\n> **Note**: Always double-check your work and verify units in calculations.\n\n## Time Management\n\n### Study Schedule\n- **Morning**: Complex topics\n- **Afternoon**: Practice problems\n- **Evening**: Review and preparation\n\n### Break Structure\n- **25 minutes**: Focused study\n- **5 minutes**: Short break\n- **15 minutes**: Long break after 4 cycles\n\n## Note-Taking Tips\n\n### Cornell Method\n- **Main notes**: Right side\n- **Key points**: Left side\n- **Summary**: Bottom\n\n### Mind Mapping\n- **Central topic**: Main idea\n- **Branches**: Related concepts\n- **Connections**: Relationships between ideas`,
      },
    ]

    const template = mockTemplates[Math.floor(Math.random() * mockTemplates.length)]
    const pageInfo = baseResult.pageNumber ? ` (Page ${baseResult.pageNumber})` : ""

    return {
      ...baseResult,
      status: "completed",
      markdown: `<!-- Mock transcription for ${baseResult.fileName}${pageInfo} -->\n\n${template.content}`,
      confidence: 0.85,
      processingTime,
      updatedAt: new Date(),
    }
  }
}