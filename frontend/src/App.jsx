import { useState } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Upload, FileText, Brain, BookOpen, Zap, CheckCircle, ArrowRight, AlertCircle, Loader2 } from 'lucide-react'
import SummaryView from './components/SummaryView.jsx'
import QuizView from './components/QuizView.jsx'
import FlashcardsView from './components/FlashcardsView.jsx'
import HistoryView from './components/HistoryView.jsx'
import APIService from './services/api.js'
import './App.css'

function App() {
  const [currentView, setCurrentView] = useState('landing')
  const [uploadedFile, setUploadedFile] = useState(null)
  const [documentId, setDocumentId] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingStep, setProcessingStep] = useState('')
  const [error, setError] = useState(null)

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isVideo =
      file.type?.startsWith('video/') ||
      /\.(mp4|webm|mov|m4v|mkv)$/i.test(file.name);

    if (!isPdf && !isVideo) {
      setError('Please select a PDF or a video file (.mp4, .webm, .mov, .m4v, .mkv).');
      return;
    }

    try {
      setError(null);
      setUploadedFile(file);
      setCurrentView('processing');
      setIsProcessing(true);
      setProcessingStep('Uploading file...');

      //upload
      const { documentId: docId } = await APIService.uploadDocument(file);
      setDocumentId(docId);
      console.log('[upload] documentId =', docId);

      //start processing
      setProcessingStep(isVideo ? 'Extracting audio…' : 'Processing document…');
      await APIService.processDocument(docId);

      //check status until done
      const pollStatus = async () => {
        try {
          const statusResponse = await APIService.getProcessingStatus(docId);
          const step = statusResponse.step || statusResponse.status; // support both shapes

          if (step === 'extracting') {
            setProcessingStep('Extracting audio…');
            setTimeout(pollStatus, 2000);
          } else if (step === 'transcribing') {
            setProcessingStep('Transcribing lecture…');
            setTimeout(pollStatus, 2000);
          } else if (step === 'processing' || step === 'queued') {
            setProcessingStep('AI is analyzing your content...');
            setTimeout(pollStatus, 2000);
          } else if (step === 'completed') {
            setIsProcessing(false);
            setCurrentView('results'); //crossroads page
          } else if (step === 'failed') {
            setError(statusResponse.error || 'Processing failed. Please try again.');
            setIsProcessing(false);
            setCurrentView('upload');
          } else {
            //keep polling
            setTimeout(pollStatus, 2000);
          }
        } catch (err) {
          setError(err.message || 'Failed to check status.');
          setIsProcessing(false);
          setCurrentView('upload');
        }
      };

      setTimeout(pollStatus, 1000); //kick off polling
    } catch (err) {
      setError(err.message || 'Upload failed.');
      setIsProcessing(false);
      setCurrentView('upload');
    }
  };


  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = async (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file && file.type === 'application/pdf') {
      const fakeEvent = {
        target: {
          files: [file]
        }
      }
      await handleFileUpload(fakeEvent)
    } else {
      setError('Please drop a valid PDF file.')
    }
  }

  const resetApp = () => {
    setCurrentView('upload')
    setUploadedFile(null)
    setDocumentId(null)
    setIsProcessing(false)
    setProcessingStep('')
    setError(null)
  }

  //view components
  if (currentView === 'summary') {
    return <SummaryView documentId={documentId} onBack={() => setCurrentView('results')} />
  }

  if (currentView === 'quiz') {
    return <QuizView documentId={documentId} onBack={() => setCurrentView('results')} />
  }

  if (currentView === 'flashcards') {
    return <FlashcardsView documentId={documentId} onBack={() => setCurrentView('results')} />
  }

  const LandingPage = () => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      {/* Header */}
      <header className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Brain className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">NoteAI</span>
          </div>
          <div className="flex items-center gap-2">
          <Button onClick={() => setCurrentView('history')}>History</Button>
</div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            AI-Powered Study Assistant for
            <span className="text-blue-600"> Computer Science</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Transform your PDF lecture slides into structured summaries, interactive quizzes, 
            and flashcards. Enhance your learning with AI-powered study tools.
          </p>
          <Button 
            size="lg" 
            className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
            onClick={() => setCurrentView('upload')}
          >
            Get Started <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Powerful Features for Better Learning
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <FileText className="h-12 w-12 text-blue-600 mx-auto mb-4" />
              <CardTitle>Smart Summarization</CardTitle>
              <CardDescription>
                AI-powered extraction and summarization of key concepts from your lecture slides
              </CardDescription>
            </CardHeader>
          </Card>
          
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <Brain className="h-12 w-12 text-cyan-600 mx-auto mb-4" />
              <CardTitle>Interactive Quizzes</CardTitle>
              <CardDescription>
                Automatically generated multiple-choice questions to test your understanding
              </CardDescription>
            </CardHeader>
          </Card>
          
          <Card className="text-center hover:shadow-lg transition-shadow">
            <CardHeader>
              <BookOpen className="h-12 w-12 text-orange-600 mx-auto mb-4" />
              <CardTitle>Smart Flashcards</CardTitle>
              <CardDescription>
                Spaced repetition flashcards for long-term knowledge retention
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* How It Works */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="bg-blue-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Upload className="h-8 w-8 text-blue-600" />
              </div>
              <h3 className="font-semibold mb-2">1. Upload PDF</h3>
              <p className="text-gray-600">Upload your lecture slides in PDF format</p>
            </div>
            
            <div className="text-center">
              <div className="bg-cyan-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Zap className="h-8 w-8 text-cyan-600" />
              </div>
              <h3 className="font-semibold mb-2">2. AI Processing</h3>
              <p className="text-gray-600">Our AI analyzes and extracts key information</p>
            </div>
            
            <div className="text-center">
              <div className="bg-orange-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <Brain className="h-8 w-8 text-orange-600" />
              </div>
              <h3 className="font-semibold mb-2">3. Generate Content</h3>
              <p className="text-gray-600">Creates summaries, quizzes, and flashcards</p>
            </div>
            
            <div className="text-center">
              <div className="bg-green-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                <BookOpen className="h-8 w-8 text-green-600" />
              </div>
              <h3 className="font-semibold mb-2">4. Study & Learn</h3>
              <p className="text-gray-600">Use the generated materials to enhance learning</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )

  const UploadPage = () => (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <Brain className="h-12 w-12 text-blue-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Upload Your PDF</h1>
            <p className="text-gray-600">Upload your computer science lecture slides to get started</p>
          </div>
          
          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" />
              {error}
            </div>
          )}
          
          <Card>
            <CardContent className="p-8">
              <div 
                className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center hover:border-blue-400 transition-colors cursor-pointer"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-upload').click()}
              >
                <Upload className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Drag and drop your PDF here
                </h3>
                <p className="text-gray-600 mb-4">or click to browse files</p>
                <Button variant="outline">Choose File</Button>
                <input
                  id="file-upload"
                  type="file"
                  accept="application/pdf,video/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
              
              <div className="mt-6 text-center">
                <p className="text-sm text-gray-500">
                  Supported format: PDF • Maximum file size: 16MB
                </p>
              </div>
            </CardContent>
          </Card>
          
          <div className="text-center mt-6">
            <Button variant="ghost" onClick={() => setCurrentView('landing')}>
              ← Back to Home
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  const ProcessingPage = () => (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Processing Your PDF</h1>
            <p className="text-gray-600">Our AI is analyzing your content...</p>
          </div>
          
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <p className="text-lg text-gray-700 mb-4">{processingStep}</p>
                <div className="bg-gray-200 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full animate-pulse w-3/4" />
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  This may take a few minutes depending on document size...
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )

  const ResultsPage = () => (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Processing Complete!</h1>
            <p className="text-gray-600">Your study materials are ready</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <FileText className="h-8 w-8 text-blue-600 mb-2" />
                <CardTitle>Summary</CardTitle>
                <CardDescription>
                  AI-generated summary of key concepts from your lecture slides
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => setCurrentView('summary')}>
                  View Summary
                </Button>
              </CardContent>
            </Card>
            
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <Brain className="h-8 w-8 text-cyan-600 mb-2" />
                <CardTitle>Quiz</CardTitle>
                <CardDescription>
                  Interactive multiple-choice questions to test your knowledge
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => setCurrentView('quiz')}>
                  Take Quiz
                </Button>
              </CardContent>
            </Card>
            
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardHeader>
                <BookOpen className="h-8 w-8 text-orange-600 mb-2" />
                <CardTitle>Flashcards</CardTitle>
                <CardDescription>
                  Study cards for spaced repetition and memory retention
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full" onClick={() => setCurrentView('flashcards')}>
                  Study Cards
                </Button>
              </CardContent>
            </Card>
          </div>
          
          <div className="text-center mt-8">
            <Button variant="outline" onClick={resetApp}>
              Upload Another PDF
            </Button>
          </div>
          <div className="text-center mt-8">
            <Button variant="outline" onClick={() => setCurrentView('history')}>
              Back to history page
            </Button>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="App">
      {currentView === 'landing' && <LandingPage />}
      {currentView === 'upload' && <UploadPage />}
      {currentView === 'processing' && <ProcessingPage />}
      {currentView === 'results' && <ResultsPage />}
      {currentView === 'history' && <HistoryView onSelect={(it, mode)=>{
        setUploadedFile({ name: it.original_filename || it.filename || 'File' });
        setDocumentId(it.id || it.file_id || it.documentId);
        setCurrentView(mode === 'quiz' ? 'results' : 'results');
      }} />}
    </div>
  )
}

export default App

