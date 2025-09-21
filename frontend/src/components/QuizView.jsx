import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Brain, ArrowLeft, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import APIService from '../services/api'

function QuizView({ documentId, onBack }) {
  const [quiz, setQuiz] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [selectedAnswers, setSelectedAnswers] = useState({})
  const [showResults, setShowResults] = useState(false)
  const [score, setScore] = useState(0)

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true)
        const data = await APIService.getQuiz(documentId);
        setQuiz({ questions: data.questions || [] });
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    if (documentId) {
      fetchQuiz()
    }
  }, [documentId])

  const handleAnswerSelect = (questionId, answer) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }))
  }

  const handleNext = () => {
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    }
  }

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1)
    }
  }

  const handleSubmit = () => {
    let correctAnswers = 0
    quiz.questions.forEach(question => {
      if (selectedAnswers[question.id] === question.correct_answer) {
        correctAnswers++
      }
    })
    setScore(correctAnswers)
    setShowResults(true)
  }

  const resetQuiz = () => {
    setCurrentQuestion(0)
    setSelectedAnswers({})
    setShowResults(false)
    setScore(0)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center">
              <Loader2 className="h-12 w-12 text-blue-600 mx-auto mb-4 animate-spin" />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Loading Quiz</h1>
              <p className="text-gray-600">Please wait while we retrieve your quiz...</p>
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

  if (showResults) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <div className="flex items-center justify-center mb-4">
                {score >= quiz.questions.length * 0.7 ? (
                  <CheckCircle className="h-16 w-16 text-green-600" />
                ) : (
                  <XCircle className="h-16 w-16 text-orange-600" />
                )}
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Quiz Complete!</h1>
              <p className="text-xl text-gray-600 mb-4">
                You scored {score} out of {quiz.questions.length}
              </p>
              <div className="flex justify-center space-x-4">
                <Button onClick={resetQuiz}>Retake Quiz</Button>
                <Button onClick={onBack} variant="outline">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Results
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              {quiz.questions.map((question, index) => (
                <Card key={question.id} className={`${
                  selectedAnswers[question.id] === question.correct_answer 
                    ? 'border-green-500 bg-green-50' 
                    : 'border-red-500 bg-red-50'
                }`}>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>Question {index + 1}</span>
                      {selectedAnswers[question.id] === question.correct_answer ? (
                        <CheckCircle className="h-5 w-5 text-green-600" />
                      ) : (
                        <XCircle className="h-5 w-5 text-red-600" />
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="font-medium mb-4">{question.question_text}</p>
                    <div className="space-y-2 mb-4">
                      {Object.entries(question.options).map(([key, value]) => (
                        <div
                          key={key}
                          className={`p-3 rounded border ${
                            key === question.correct_answer
                              ? 'bg-green-100 border-green-500 text-green-800'
                              : selectedAnswers[question.id] === key
                              ? 'bg-red-100 border-red-500 text-red-800'
                              : 'bg-gray-50 border-gray-300'
                          }`}
                        >
                          <button type="button" onClick={() => setSelectedAnswers(prev => ({ ...prev, [question.id]: key }))} className="w-full text-left"><span className="font-medium">{key}.</span> {value}</button>
                        </div>
                      ))}
                    </div>
                    {question.explanation && (
                      <div className="bg-blue-50 border border-blue-200 p-3 rounded">
                        <p className="text-sm text-blue-800">
                          <strong>Explanation:</strong> {question.explanation}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const question = quiz?.questions[currentQuestion]
  const progress = ((currentQuestion + 1) / quiz?.questions.length) * 100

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
              <h1 className="text-3xl font-bold text-gray-900">Interactive Quiz</h1>
              <p className="text-gray-600">Question {currentQuestion + 1} of {quiz?.questions.length}</p>
            </div>
            <div className="w-24"></div>
          </div>

          <div className="mb-6">
            <div className="bg-gray-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {question && (
            <Card>
              <CardHeader>
                <div className="flex items-center space-x-2">
                  <Brain className="h-6 w-6 text-blue-600" />
                  <CardTitle>Question {currentQuestion + 1}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-lg font-medium mb-6">{question.question_text}</p>
                
                <div className="space-y-3 mb-6">
                  {Object.entries(question.options).map(([key, value]) => (
                    <button
                      key={key}
                      onClick={() => handleAnswerSelect(question.id, key)}
                      className={`w-full text-left p-4 rounded-lg border transition-colors ${
                        selectedAnswers[question.id] === key
                          ? 'bg-blue-100 border-blue-500 text-blue-800'
                          : 'bg-white border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <button type="button" onClick={() => setSelectedAnswers(prev => ({ ...prev, [question.id]: key }))} className="w-full text-left"><span className="font-medium">{key}.</span> {value}</button>
                    </button>
                  ))}
                </div>

                <div className="flex justify-between">
                  <Button 
                    onClick={handlePrevious} 
                    disabled={currentQuestion === 0}
                    variant="outline"
                  >
                    Previous
                  </Button>
                  
                  {currentQuestion === quiz.questions.length - 1 ? (
                    <Button 
                      onClick={handleSubmit}
                      disabled={!selectedAnswers[question.id]}
                    >
                      Submit Quiz
                    </Button>
                  ) : (
                    <Button 
                      onClick={handleNext}
                      disabled={!selectedAnswers[question.id]}
                    >
                      Next
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

export default QuizView

