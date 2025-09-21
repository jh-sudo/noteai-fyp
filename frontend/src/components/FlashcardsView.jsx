import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { BookOpen, ArrowLeft, RotateCcw, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import APIService from '../services/api'

function FlashcardsView({ documentId, onBack }) {
  const [flashcards, setFlashcards] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentCard, setCurrentCard] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [studiedCards, setStudiedCards] = useState(new Set())

  useEffect(() => {
    const fetchFlashcards = async () => {
      try {
        setLoading(true)
        const data = await APIService.getFlashcards(documentId);
        setFlashcards(data.cards || []);
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (documentId) {
      fetchFlashcards()
    }
  }, [documentId])

  const handleNext = () => {
    if (currentCard < flashcards.length - 1) {
      setCurrentCard(currentCard + 1)
      setIsFlipped(false)
    }
  }

  const handlePrevious = () => {
    if (currentCard > 0) {
      setCurrentCard(currentCard - 1)
      setIsFlipped(false)
    }
  }

  const handleFlip = () => {
    setIsFlipped(!isFlipped)
    if (!isFlipped) {
      setStudiedCards(prev => new Set([...prev, currentCard]))
    }
  }

  const resetProgress = () => {
    setCurrentCard(0)
    setIsFlipped(false)
    setStudiedCards(new Set())
  }

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800'
      case 'hard': return 'bg-red-100 text-red-800'
      default: return 'bg-yellow-100 text-yellow-800'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Loading Flashcards</h1>
              <p className="text-gray-600">Please wait while we retrieve your flashcards...</p>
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

  if (flashcards.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <BookOpen className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">No Flashcards Available</h1>
              <p className="text-gray-600 mb-4">No flashcards were generated for this document.</p>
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

  const card = flashcards[currentCard]
  const progress = ((currentCard + 1) / flashcards.length) * 100
  const studiedProgress = (studiedCards.size / flashcards.length) * 100

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <Button onClick={onBack} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Results
            </Button>
            <div className="text-center">
              <h1 className="text-3xl font-bold text-gray-900">Study Flashcards</h1>
              <p className="text-gray-600">Card {currentCard + 1} of {flashcards.length}</p>
            </div>
            <Button onClick={resetProgress} variant="outline">
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset
            </Button>
          </div>

          <div className="mb-6 space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            
            <div className="flex justify-between text-sm text-gray-600">
              <span>Studied</span>
              <span>{studiedCards.size} of {flashcards.length}</span>
            </div>
            <div className="bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${studiedProgress}%` }}
              />
            </div>
          </div>

          <div className="mb-6">
            <Card 
              className={`min-h-[400px] cursor-pointer transition-all duration-300 transform ${
                isFlipped ? 'bg-blue-50 border-blue-300' : 'bg-white border-gray-300'
              } hover:shadow-lg`}
              onClick={handleFlip}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <BookOpen className="h-6 w-6 text-blue-600" />
                    <CardTitle>{isFlipped ? 'Answer' : 'Question'}</CardTitle>
                  </div>
                  <div className="flex items-center space-x-2">
                    {card.category && (
                      <span className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm">
                        {card.category}
                      </span>
                    )}
                    <span className={`px-2 py-1 rounded text-sm ${getDifficultyColor(card.difficulty)}`}>
                      {card.difficulty}
                    </span>
                  </div>
                </div>
                <CardDescription>
                  {isFlipped ? 'Click to see the question' : 'Click to reveal the answer'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center min-h-[200px]">
                  <p className="text-lg text-center leading-relaxed">
                    {isFlipped ? card.back_text : card.front_text}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-between items-center">
            <Button 
              onClick={handlePrevious} 
              disabled={currentCard === 0}
              variant="outline"
            >
              <ChevronLeft className="mr-2 h-4 w-4" />
              Previous
            </Button>
            
            <div className="flex space-x-2">
              <Button onClick={handleFlip} variant="outline">
                {isFlipped ? 'Show Question' : 'Show Answer'}
              </Button>
            </div>
            
            <Button 
              onClick={handleNext}
              disabled={currentCard === flashcards.length - 1}
            >
              Next
              <ChevronRight className="ml-2 h-4 w-4" />
            </Button>
          </div>

          {studiedCards.size === flashcards.length && (
            <div className="mt-8 text-center">
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded">
                🎉 Congratulations! You've studied all flashcards!
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default FlashcardsView

