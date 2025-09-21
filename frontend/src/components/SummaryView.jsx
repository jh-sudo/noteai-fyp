import { useState, useEffect, useMemo  } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { FileText, ArrowLeft, Download, Loader2 } from 'lucide-react'
import APIService from '../services/api'

function SummaryView({ documentId, onBack }) {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true)
        const text = await APIService.getSummary(documentId);
        setSummary(typeof text === "string" ? text : "");
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (documentId) {
      fetchSummary()
    }
  }, [documentId])

  const handleExport = () => {
    if (summary) {
      const element = document.createElement('a')
      const file = new Blob([summary.content], { type: 'text/plain' })
      element.href = URL.createObjectURL(file)
      element.download = 'summary.txt'
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
    }
  }
  
  const keyConcepts = useMemo(() => {
    const kc = summary?.key_concepts;
    if (!kc) return [];
    if (Array.isArray(kc)) return kc;
    try { return JSON.parse(kc); } catch { return []; }
  }, [summary]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Loading Summary</h1>
              <p className="text-gray-600">Please wait while we retrieve your summary...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                Error: {error}
              </div>
              <Button onClick={onBack} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Results
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center space-x-4">
              <Button onClick={onBack} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Results
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">AI-Generated Summary</h1>
                <p className="text-gray-600">Key concepts and insights from your document</p>
              </div>
            </div>
            <Button onClick={handleExport} variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export Summary
            </Button>
          </div>

          <Card>
            <CardHeader>
              <div className="flex items-center space-x-2">
                <FileText className="h-6 w-6 text-blue-600" />
                <CardTitle>Document Summary</CardTitle>
              </div>
              <CardDescription>
                AI-powered analysis of your lecture material
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                <div className="whitespace-pre-wrap text-gray-800 leading-relaxed">
                  {typeof summary === "string"
                    ? summary
                    : (summary?.content ?? summary?.summary ?? "")}
                </div>
              </div>
            </CardContent>
          </Card>

          {summary?.key_concepts && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Key Concepts</CardTitle>
                <CardDescription>
                  Important terms and concepts identified in your document
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const kc = summary?.key_concepts;
                    if (!kc) return null;

                    let arr;
                    if (Array.isArray(kc)) {
                      arr = kc;
                    } else {
                      try {
                        arr = JSON.parse(kc);
                      } catch {
                        arr = [];
                      }
                    }
                    if (!Array.isArray(arr) || arr.length === 0) return null;
                    return arr.map((concept, index) => (
                      <span
                        key={index}
                        className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"
                      >
                        {String(concept)}
                      </span>
                    ));
                  })()}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default SummaryView

