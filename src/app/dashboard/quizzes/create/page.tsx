'use client'

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { ArrowLeft, Sparkles, Loader2, BookOpen } from "lucide-react";
import Link from "next/link";
import { apiPost } from "@/lib/api-utils";
import { motion } from "framer-motion";

export default function QuizCreatePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      setError("Please enter a quiz title");
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const response = await apiPost<{ quiz: { id: string } }>('/api/quiz', {
        title,
        description
      });

      if (response.data && response.data.quiz) {
        router.push(`/dashboard/quizzes/edit/${response.data.quiz.id}`);
      } else {
        setError("Failed to create quiz. Please try again.");
      }
    } catch (err) {
      console.error("Error creating quiz:", err);
      setError("An error occurred while creating the quiz.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 pb-20 flex items-center justify-center">
      <div className="max-w-2xl w-full">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link href="/dashboard/quizzes">
            <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10 pl-0 mb-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Quizzes
            </Button>
          </Link>

          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
              <BookOpen className="h-8 w-8" />
            </div>
            Create New Quiz
          </h1>
          <p className="text-gray-400">
            Start by giving your quiz a title and description. You'll add questions in the next step.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <GlassCard className="p-8">
            <form onSubmit={handleCreateQuiz} className="space-y-6">
              <div className="space-y-2">
                <label htmlFor="title" className="text-sm font-medium text-gray-300">
                  Quiz Title
                </label>
                <Input
                  id="title"
                  placeholder="e.g., Introduction to React Hooks"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="bg-black/20 border-white/10 text-white h-12 text-lg focus:border-purple-500/50"
                  autoFocus
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="description" className="text-sm font-medium text-gray-300">
                  Description (Optional)
                </label>
                <Textarea
                  id="description"
                  placeholder="Briefly describe what this quiz is about..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-black/20 border-white/10 text-white min-h-[100px] focus:border-purple-500/50"
                />
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
                  {error}
                </div>
              )}

              <div className="pt-4 flex gap-4">
                <GradientButton
                  type="submit"
                  disabled={isCreating}
                  className="w-full"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-4 w-4" />
                      Create Quiz
                    </>
                  )}
                </GradientButton>
              </div>
            </form>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}