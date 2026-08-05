'use client'

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { ArrowLeft, Save, Plus, Trash2, Check, AlertCircle, Loader2, GripVertical } from "lucide-react";
import Link from "next/link";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/lib/api-utils";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Option {
  id?: string;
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

export default function QuizEditPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = params?.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchQuiz();
  }, [quizId]);

  const fetchQuiz = async () => {
    try {
      // Use the take endpoint to get the full quiz structure including options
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
      setIsLoading(false);
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!quiz) return;
    setQuiz({ ...quiz, title: e.target.value });
  };

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    if (!quiz) return;
    setQuiz({ ...quiz, description: e.target.value });
  };

  const handleQuestionChange = (questionId: string, text: string) => {
    if (!quiz) return;
    setQuiz({
      ...quiz,
      questions: quiz.questions.map(q =>
        q.id === questionId ? { ...q, question: text } : q
      )
    });
  };

  const handleOptionChange = (questionId: string, optionIndex: number, text: string) => {
    if (!quiz) return;
    setQuiz({
      ...quiz,
      questions: quiz.questions.map(q => {
        if (q.id === questionId) {
          const newOptions = [...q.options];
          newOptions[optionIndex] = { ...newOptions[optionIndex], text };
          return { ...q, options: newOptions };
        }
        return q;
      })
    });
  };

  const handleCorrectOptionSelect = (questionId: string, optionIndex: number) => {
    if (!quiz) return;
    setQuiz({
      ...quiz,
      questions: quiz.questions.map(q => {
        if (q.id === questionId) {
          const newOptions = q.options.map((opt, idx) => ({
            ...opt,
            isCorrect: idx === optionIndex
          }));
          return { ...q, options: newOptions };
        }
        return q;
      })
    });
  };

  const handleAddQuestion = async () => {
    if (!quiz) return;

    try {
      const response = await apiPost<{ question: Question }, any>('/api/quiz-questions', {
        quiz_id: quiz.id,
        text: "New Question",
        options: [
          { text: "Option 1", is_correct: true },
          { text: "Option 2", is_correct: false },
          { text: "Option 3", is_correct: false },
          { text: "Option 4", is_correct: false }
        ]
      });

      if (response.data && response.data.question) {
        setQuiz(prev => {
          if (!prev) return null;
          return {
            ...prev,
            questions: [...prev.questions, response.data!.question]
          };
        });
      }
    } catch (err) {
      console.error("Error creating question:", err);
      setError("Failed to create new question");
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!quiz) return;

    if (confirm("Are you sure you want to delete this question?")) {
      try {
        await apiDelete(`/api/quiz-questions?id=${questionId}`);
        setQuiz({
          ...quiz,
          questions: quiz.questions.filter(q => q.id !== questionId)
        });
      } catch (err) {
        console.error("Error deleting question:", err);
        setError("Failed to delete question");
      }
    }
  };

  const handleSaveQuiz = async () => {
    if (!quiz) return;

    setIsSaving(true);
    setSuccessMessage(null);
    setError(null);

    try {
      // 1. Update Quiz Metadata
      await apiPatch('/api/quiz', {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description
      });

      // 2. Update each question and its options
      const updatePromises = quiz.questions.map(q =>
        apiPatch('/api/quiz-questions', {
          id: q.id,
          text: q.question,
          options: q.options.map((o, idx) => ({
            id: o.id,
            text: o.text,
            is_correct: o.isCorrect,
            position: idx
          }))
        })
      );

      await Promise.all(updatePromises);

      setSuccessMessage("Quiz saved successfully!");
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error("Error saving quiz:", err);
      setError("Failed to save changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading quiz..." />
      </div>
    );
  }

  if (error && !quiz) {
    return (
      <div className="min-h-screen p-4 flex items-center justify-center">
        <GlassCard className="max-w-md w-full p-8 text-center">
          <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error Loading Quiz</h2>
          <p className="text-gray-400 mb-6">{error}</p>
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

  return (
    <div className="min-h-screen p-4 md:p-8 pb-20">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <Link href="/dashboard/quizzes">
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10 pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Quizzes
            </Button>
          </Link>

          <div className="flex items-center gap-2">
            {successMessage && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-green-400 text-sm flex items-center mr-2"
              >
                <Check className="h-4 w-4 mr-1" />
                {successMessage}
              </motion.div>
            )}
            <GradientButton
              onClick={handleSaveQuiz}
              disabled={isSaving}
              className="min-w-[140px]"
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </>
              )}
            </GradientButton>
          </div>
        </div>

        {/* Quiz Details */}
        <GlassCard className="p-6 mb-8">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Quiz Title</label>
              <Input
                value={quiz?.title || ''}
                onChange={handleTitleChange}
                className="bg-black/20 border-white/10 text-white text-lg font-semibold h-12 focus:border-purple-500/50"
                placeholder="Enter quiz title"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
              <Textarea
                value={quiz?.description || ''}
                onChange={handleDescriptionChange}
                className="bg-black/20 border-white/10 text-white min-h-[80px] focus:border-purple-500/50"
                placeholder="Enter quiz description"
              />
            </div>
          </div>
        </GlassCard>

        {/* Questions */}
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-white">Questions</h2>
            <Button
              onClick={handleAddQuestion}
              variant="outline"
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Question
            </Button>
          </div>

          <AnimatePresence>
            {quiz?.questions.map((question, qIndex) => (
              <motion.div
                key={question.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
              >
                <GlassCard className="p-6 group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-white/5 text-gray-400 cursor-move">
                        <GripVertical className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-medium text-gray-400">Question {qIndex + 1}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteQuestion(question.id)}
                      className="text-gray-500 hover:text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="mb-6">
                    <Textarea
                      value={question.question}
                      onChange={(e) => handleQuestionChange(question.id, e.target.value)}
                      className="bg-black/20 border-white/10 text-white text-lg min-h-[60px] focus:border-purple-500/50"
                      placeholder="Enter your question here"
                    />
                  </div>

                  <div className="space-y-3 pl-4 border-l-2 border-white/5">
                    {question.options.map((option, oIndex) => (
                      <div key={oIndex} className="flex items-center gap-3">
                        <button
                          onClick={() => handleCorrectOptionSelect(question.id, oIndex)}
                          className={cn(
                            "w-6 h-6 rounded-full border flex items-center justify-center transition-colors",
                            option.isCorrect
                              ? "bg-green-500 border-green-500 text-white"
                              : "border-gray-600 text-transparent hover:border-gray-400"
                          )}
                          title="Mark as correct answer"
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <Input
                          value={option.text}
                          onChange={(e) => handleOptionChange(question.id, oIndex, e.target.value)}
                          className={cn(
                            "bg-black/20 border-white/10 text-white h-10 focus:border-purple-500/50",
                            option.isCorrect && "border-green-500/30 bg-green-500/5"
                          )}
                          placeholder={`Option ${oIndex + 1}`}
                        />
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>

          {quiz?.questions.length === 0 && (
            <div className="text-center py-12 border border-dashed border-white/10 rounded-xl bg-white/5">
              <p className="text-gray-400 mb-4">No questions yet.</p>
              <Button
                onClick={handleAddQuestion}
                variant="outline"
                className="bg-white/5 border-white/10 text-white hover:bg-white/10"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Your First Question
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}