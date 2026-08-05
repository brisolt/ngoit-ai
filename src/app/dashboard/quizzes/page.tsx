'use client'

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { Button } from "@/components/ui/button";
import { Plus, Search, Edit, Play, Trash2, BookOpen, BrainCircuit, Clock, Trophy, LayoutList, Sparkles, MoreVertical, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { apiGet, apiDelete } from "@/lib/api-utils";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Question {
  id: string;
  question: string;
  options: string[];
  answer: string;
}

interface Quiz {
  id: string;
  title: string;
  description?: string;
  questions?: Question[];
  question_count?: number;
  created_at?: string;
  updated_at?: string;
}

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [quizToDelete, setQuizToDelete] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    setIsLoading(true);
    try {
      const response = await apiGet<{ quizzes: Quiz[] }>('/api/quiz');
      if (response.data && response.data.quizzes) {
        setQuizzes(response.data.quizzes);
      }
    } catch (error) {
      console.error("Error fetching quizzes:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (!quizToDelete) return;

    try {
      await apiDelete(`/api/quiz?id=${quizToDelete}`);
      setQuizzes(quizzes.filter(q => q.id !== quizToDelete));
      setQuizToDelete(null);
    } catch (error) {
      console.error("Error deleting quiz:", error);
    }
  };

  const filteredQuizzes = quizzes.filter(quiz =>
    quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (quiz.description && quiz.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 pb-20">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                <BrainCircuit className="h-8 w-8" />
              </div>
              Quizzes
            </h1>
            <p className="text-gray-400 max-w-xl">
              Test your knowledge and track your progress with AI-generated quizzes.
            </p>
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            <Link href="/dashboard/quizzes/create-ai">
              <GradientButton className="w-full md:w-auto">
                <Sparkles className="mr-2 h-4 w-4" />
                AI Quiz
              </GradientButton>
            </Link>
            <Link href="/dashboard/quizzes/create">
              <Button variant="outline" className="w-full md:w-auto bg-white/5 border-white/10 text-white hover:bg-white/10">
                <Plus className="mr-2 h-4 w-4" />
                Manual
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Search and Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          <GlassCard className="md:col-span-2 p-1 flex items-center">
            <Search className="ml-3 h-5 w-5 text-gray-400" />
            <Input
              placeholder="Search your quizzes..."
              className="border-0 bg-transparent text-white placeholder:text-gray-500 focus-visible:ring-0 focus-visible:ring-offset-0"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </GlassCard>

          <GlassCard className="p-4 flex items-center justify-between bg-gradient-to-br from-purple-500/10 to-blue-500/10 border-purple-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-full bg-purple-500/20 text-purple-400">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm text-gray-400">Total Quizzes</div>
                <div className="text-xl font-bold text-white">{quizzes.length}</div>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Quiz List */}
        {isLoading ? (
          <div className="flex justify-center py-20">
            <LoadingSpinner size="lg" text="Loading quizzes..." />
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <GlassCard className="max-w-md mx-auto p-10 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-6">
                <LayoutList className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">
                {searchTerm ? 'No quizzes found' : 'No quizzes yet'}
              </h3>
              <p className="text-gray-400 mb-8">
                {searchTerm
                  ? `We couldn't find any quizzes matching "${searchTerm}"`
                  : "Create your first quiz to start testing your knowledge."}
              </p>
              <Link href="/dashboard/quizzes/create-ai">
                <GradientButton>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Create AI Quiz
                </GradientButton>
              </Link>
            </GlassCard>
          </motion.div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            <AnimatePresence>
              {filteredQuizzes.map((quiz) => (
                <motion.div key={quiz.id} variants={itemVariants} layout>
                  <GlassCard className="h-full flex flex-col group hover:border-purple-500/30 transition-colors duration-300">
                    <div className="p-6 flex-1">
                      <div className="flex justify-between items-start mb-4">
                        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform duration-300">
                          <BookOpen className="h-5 w-5" />
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white hover:bg-white/10">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-[#0A0A0F] border-white/10 text-gray-300">
                            <DropdownMenuItem onClick={() => router.push(`/dashboard/quizzes/edit/${quiz.id}`)} className="cursor-pointer focus:bg-white/10 focus:text-white">
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setQuizToDelete(quiz.id)}
                              className="text-red-400 focus:text-red-300 focus:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>

                      <h3 className="text-lg font-bold text-white mb-2 line-clamp-1 group-hover:text-purple-400 transition-colors">
                        {quiz.title}
                      </h3>
                      <p className="text-sm text-gray-400 line-clamp-2 mb-4 min-h-[40px]">
                        {quiz.description || "No description provided."}
                      </p>

                      <div className="flex items-center gap-4 text-xs text-gray-500 mb-4">
                        <div className="flex items-center gap-1">
                          <LayoutList className="h-3 w-3" />
                          <span>{quiz.question_count || quiz.questions?.length || 0} Questions</span>
                        </div>
                        {quiz.updated_at && (
                          <div className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            <span>{new Date(quiz.updated_at).toLocaleDateString()}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 border-t border-white/5 bg-white/5">
                      <Link href={`/dashboard/quizzes/take/${quiz.id}`} className="block w-full">
                        <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white border-0">
                          <Play className="mr-2 h-4 w-4" />
                          Start Quiz
                        </Button>
                      </Link>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!quizToDelete} onOpenChange={(open) => !open && setQuizToDelete(null)}>
        <AlertDialogContent className="bg-[#0A0A0F] border-white/10 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription className="text-gray-400">
              This action cannot be undone. This will permanently delete the quiz and all its questions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-white/5 border-white/10 text-white hover:bg-white/10 hover:text-white">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteQuiz}
              className="bg-red-600 hover:bg-red-700 text-white border-0"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}