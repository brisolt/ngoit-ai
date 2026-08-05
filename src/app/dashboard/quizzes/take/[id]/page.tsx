'use client'

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, Timer, XCircle, RotateCw, Trophy, AlertCircle, ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import Link from 'next/link';
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { apiGet } from "@/lib/api-utils";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import confetti from 'canvas-confetti';
import { cn } from "@/lib/utils";

interface Option {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: string;
  question: string;
  options: Option[];
}

interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: Question[];
}

export default function QuizTakePage() {
  const params = useParams();
  const router = useRouter();
  const quizId = params?.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [correctAnswers, setCorrectAnswers] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const response = await apiGet<{ quiz: Quiz }>(`/api/quiz/take?id=${quizId}`);
        if (response.data && response.data.quiz) {
          setQuiz(response.data.quiz);
        } else {
          setError("Quiz not found");
        }
      } catch (err) {
        console.error("Error fetching quiz:", err);
        setError("Failed to load quiz");
      } finally {
        setLoading(false);
      }
    };

    if (quizId) {
      fetchQuiz();
    }
  }, [quizId]);

  // Timer effect
  useEffect(() => {
    if (loading || isQuizComplete || !quiz) return;

    const interval = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [loading, isQuizComplete, quiz]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleOptionSelect = (optionId: string) => {
    if (isAnswered) return;
    setSelectedOptionId(optionId);
  };

  const handleSubmitAnswer = () => {
    if (!selectedOptionId || !quiz) return;

    const currentQuestion = quiz.questions[currentQuestionIndex];
    const selectedOption = currentQuestion.options.find(o => o.id === selectedOptionId);

    if (selectedOption?.isCorrect) {
      setCorrectAnswers(prev => prev + 1);
      triggerConfetti();
    }

    setIsAnswered(true);
  };

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#8b5cf6', '#3b82f6', '#06b6d4']
    });
  };

  const handleNextQuestion = () => {
    if (!quiz) return;

    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedOptionId(null);
      setIsAnswered(false);
    } else {
      setIsQuizComplete(true);
      if (correctAnswers === quiz.questions.length) {
        triggerConfetti();
      }
    }
  };

  const handleRestartQuiz = () => {
    setCurrentQuestionIndex(0);
    setSelectedOptionId(null);
    setIsAnswered(false);
    setCorrectAnswers(0);
    setTimer(0);
    setIsQuizComplete(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading quiz..." />
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="min-h-screen p-4 flex items-center justify-center">
        <GlassCard className="max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Error Loading Quiz</h2>
          <p className="text-gray-400 mb-6">{error || "Quiz not found"}</p>
          <Link href="/dashboard/quizzes">
            <Button variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Quizzes
            </Button>
          </Link>
        </GlassCard>
      </div>
    );
  }

  if (isQuizComplete) {
    const score = Math.round((correctAnswers / quiz.questions.length) * 100);

    return (
      <div className="min-h-screen p-4 md:p-8 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-2xl"
        >
          <GlassCard className="p-8 md:p-12 text-center relative overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-full h-64 bg-purple-500/20 blur-[100px] rounded-full pointer-events-none" />

            <div className="relative z-10">
              <div className="mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">{quiz.title}</h1>
                <p className="text-gray-400">Quiz Completed</p>
              </div>

              <div className="flex justify-center mb-10">
                <div className="relative w-48 h-48">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="96"
                      cy="96"
                      r="88"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      className="text-white/10"
                    />
                    <circle
                      cx="96"
                      cy="96"
                      r="88"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      strokeDasharray={2 * Math.PI * 88}
                      strokeDashoffset={2 * Math.PI * 88 * (1 - score / 100)}
                      className={cn(
                        "transition-all duration-1000 ease-out",
                        score >= 80 ? "text-green-500" : score >= 60 ? "text-yellow-500" : "text-red-500"
                      )}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-5xl font-bold text-white">{score}%</span>
                    <span className="text-sm text-gray-400 mt-1">Score</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="text-sm text-gray-400 mb-1">Correct Answers</div>
                  <div className="text-2xl font-bold text-white">
                    {correctAnswers} <span className="text-gray-500 text-lg">/ {quiz.questions.length}</span>
                  </div>
                </div>
                <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="text-sm text-gray-400 mb-1">Time Taken</div>
                  <div className="text-2xl font-bold text-white">{formatTime(timer)}</div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/dashboard/quizzes">
                  <Button variant="outline" className="w-full sm:w-auto bg-white/5 border-white/10 text-white hover:bg-white/10 h-12 px-8">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Quizzes
                  </Button>
                </Link>
                <GradientButton onClick={handleRestartQuiz} className="w-full sm:w-auto h-12 px-8">
                  <RotateCw className="mr-2 h-4 w-4" />
                  Try Again
                </GradientButton>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];

  return (
    <div className="min-h-screen p-4 md:p-8 pb-20">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <Link href="/dashboard/quizzes">
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10 pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Exit Quiz
            </Button>
          </Link>

          <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
            <Timer className="h-4 w-4 text-purple-400" />
            <span className="text-sm font-medium text-white">{formatTime(timer)}</span>
          </div>
        </div>

        {/* Progress */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">
              Question {currentQuestionIndex + 1} of {quiz.questions.length}
            </span>
            <span className="text-sm font-medium text-purple-400">
              {Math.round(((currentQuestionIndex + 1) / quiz.questions.length) * 100)}%
            </span>
          </div>
          <Progress value={((currentQuestionIndex + 1) / quiz.questions.length) * 100} className="h-2 bg-white/10" indicatorClassName="bg-gradient-to-r from-purple-500 to-blue-500" />
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestion.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <GlassCard className="p-6 md:p-8 mb-6">
              <h2 className="text-xl md:text-2xl font-semibold text-white mb-8 leading-relaxed">
                {currentQuestion.question}
              </h2>

              <div className="space-y-3">
                {currentQuestion.options.map((option, index) => {
                  const isSelected = selectedOptionId === option.id;
                  const isCorrect = option.isCorrect;

                  let buttonStyle = "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-gray-300";
                  let icon = <div className="w-6 h-6 rounded-full border border-gray-500 flex items-center justify-center text-xs text-gray-500">{String.fromCharCode(65 + index)}</div>;

                  if (isAnswered) {
                    if (isCorrect) {
                      buttonStyle = "bg-green-500/20 border-green-500/50 text-white";
                      icon = <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center"><CheckCircle className="h-4 w-4 text-white" /></div>;
                    } else if (isSelected && !isCorrect) {
                      buttonStyle = "bg-red-500/20 border-red-500/50 text-white";
                      icon = <div className="w-6 h-6 rounded-full bg-red-500 flex items-center justify-center"><XCircle className="h-4 w-4 text-white" /></div>;
                    } else {
                      buttonStyle = "bg-white/5 border-white/10 text-gray-500 opacity-50";
                    }
                  } else if (isSelected) {
                    buttonStyle = "bg-purple-500/20 border-purple-500 text-white ring-1 ring-purple-500";
                    icon = <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center text-xs text-white">{String.fromCharCode(65 + index)}</div>;
                  }

                  return (
                    <motion.button
                      key={option.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      onClick={() => handleOptionSelect(option.id)}
                      disabled={isAnswered}
                      className={cn(
                        "w-full text-left p-4 rounded-xl border transition-all duration-200 flex items-center gap-4",
                        buttonStyle
                      )}
                    >
                      {icon}
                      <span className="flex-1">{option.text}</span>
                    </motion.button>
                  );
                })}
              </div>
            </GlassCard>
          </motion.div>
        </AnimatePresence>

        {/* Controls */}
        <div className="flex justify-end">
          {!isAnswered ? (
            <GradientButton
              onClick={handleSubmitAnswer}
              disabled={!selectedOptionId}
              className="w-full md:w-auto px-8 h-12 text-lg"
            >
              Submit Answer
            </GradientButton>
          ) : (
            <GradientButton
              onClick={handleNextQuestion}
              className="w-full md:w-auto px-8 h-12 text-lg"
            >
              {currentQuestionIndex < quiz.questions.length - 1 ? (
                <>
                  Next Question
                  <ChevronRight className="ml-2 h-5 w-5" />
                </>
              ) : (
                <>
                  View Results
                  <Trophy className="ml-2 h-5 w-5" />
                </>
              )}
            </GradientButton>
          )}
        </div>
      </div>
    </div>
  );
}