import { NextRequest, NextResponse } from "next/server"
import { generateText } from "ai"
import { google } from "@ai-sdk/google"

export async function POST(request: NextRequest) {
    try {
        console.log("=== TESTING GEMINI API WITH IMAGE ===")

        // Check API key
        const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY
        console.log("API key present:", !!apiKey)
        console.log("API key length:", apiKey?.length || 0)

        if (!apiKey) {
            return NextResponse.json({ error: "No API key found" }, { status: 500 })
        }

        // Create a simple 1x1 PNG image
        const pngData = new Uint8Array([
            0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
            0x00, 0x00, 0x00, 0x0d, // IHDR chunk length
            0x49, 0x48, 0x44, 0x52, // IHDR
            0x00, 0x00, 0x00, 0x01, // width: 1
            0x00, 0x00, 0x00, 0x01, // height: 1
            0x08, 0x02, 0x00, 0x00, 0x00, // bit depth, color type, compression, filter, interlace
            0x90, 0x77, 0x53, 0xde, // CRC
            0x00, 0x00, 0x00, 0x0c, // IDAT chunk length
            0x49, 0x44, 0x41, 0x54, // IDAT
            0x08, 0x99, 0x01, 0x01, 0x00, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01, // IDAT data
            0x00, 0x00, 0x00, 0x00, // IEND chunk length
            0x49, 0x45, 0x4e, 0x44, // IEND
            0xae, 0x42, 0x60, 0x82  // CRC
        ])

        // Test image processing with different models
        const models = ["gemini-1.5-pro", "gemini-1.5-flash", "gemini-pro"]

        for (const modelName of models) {
            try {
                console.log(`Testing ${modelName} with image...`)
                const result = await generateText({
                    model: google(modelName),
                    messages: [
                        {
                            role: "user",
                            content: [
                                { type: "text", text: "What do you see in this image? Describe it briefly." },
                                { type: "file", data: pngData, mediaType: "image/png" },
                            ],
                        },
                    ],
                })

                console.log(`✅ ${modelName} image test successful`)
                console.log("Response:", result.text)

                return NextResponse.json({
                    success: true,
                    response: result.text,
                    model: modelName
                })
            } catch (error) {
                console.log(`❌ ${modelName} failed:`, error instanceof Error ? error.message : "Unknown error")
                continue
            }
        }

        return NextResponse.json({
            error: "No working model found for image processing"
        }, { status: 500 })

    } catch (error) {
        console.error("❌ Gemini API image test failed:", error)
        return NextResponse.json({
            error: error instanceof Error ? error.message : "Unknown error",
            details: error instanceof Error ? error.stack : undefined
        }, { status: 500 })
    }
} 