"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { FileText, Zap, Brain, Edit3 } from "lucide-react"

export function ThinknoteLanding() {
  return (
    <div className="max-w-4xl mx-auto space-y-12">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="space-y-4">
          <Badge variant="secondary" className="px-4 py-2">
            <Zap className="h-4 w-4 mr-2" />
            AI-Powered Document Processing
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900">
            Transform Your
            <span className="text-blue-600 block">Handwritten Notes</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Upload images of your handwritten notes and instantly convert them to structured Markdown with AI-powered
            transcription.
          </p>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="text-center">
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Brain className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">AI Transcription</h3>
            <p className="text-gray-600 text-sm">
              Advanced AI analyzes your handwriting and converts it to clean, structured Markdown format.
            </p>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <FileText className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Multiple Formats</h3>
            <p className="text-gray-600 text-sm">
              Support for images (PNG, JPG, WEBP) and PDF files. Process multiple documents at once.
            </p>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardContent className="p-6">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Edit3 className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="text-lg font-semibold mb-2">Rich Editor</h3>
            <p className="text-gray-600 text-sm">
              Edit and refine your transcribed content with our powerful Markdown editor and live preview.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* How It Works */}
      <div className="space-y-8">
        <h2 className="text-3xl font-bold text-center text-gray-900">How It Works</h2>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              1
            </div>
            <h3 className="text-xl font-semibold">Upload</h3>
            <p className="text-gray-600">
              Drag and drop your handwritten notes, sketches, or PDF documents into the upload zone.
            </p>
          </div>

          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              2
            </div>
            <h3 className="text-xl font-semibold">Process</h3>
            <p className="text-gray-600">
              Our AI analyzes your documents and converts handwriting to structured Markdown format.
            </p>
          </div>

          <div className="text-center space-y-4">
            <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
              3
            </div>
            <h3 className="text-xl font-semibold">Edit & Export</h3>
            <p className="text-gray-600">
              Review, edit, and export your converted notes as Markdown files or copy to clipboard.
            </p>
          </div>
        </div>
      </div>

      {/* Features List */}
      <div className="space-y-6">
        <h2 className="text-3xl font-bold text-center text-gray-900">Key Features</h2>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
            </div>
            <div>
              <h4 className="font-semibold">Mathematical Equations</h4>
              <p className="text-gray-600 text-sm">Automatically converts mathematical formulas to LaTeX format</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
            </div>
            <div>
              <h4 className="font-semibold">Structure Recognition</h4>
              <p className="text-gray-600 text-sm">Identifies headings, lists, and document hierarchy</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
            </div>
            <div>
              <h4 className="font-semibold">Batch Processing</h4>
              <p className="text-gray-600 text-sm">Process multiple documents simultaneously</p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
              <div className="w-2 h-2 bg-green-600 rounded-full"></div>
            </div>
            <div>
              <h4 className="font-semibold">Live Preview</h4>
              <p className="text-gray-600 text-sm">Real-time preview of your Markdown content</p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="text-center space-y-4 py-8">
        <h2 className="text-2xl font-bold text-gray-900">Ready to Get Started?</h2>
        <p className="text-gray-600">
          Upload your first document above and experience the power of AI-driven transcription.
        </p>
      </div>
    </div>
  )
}
