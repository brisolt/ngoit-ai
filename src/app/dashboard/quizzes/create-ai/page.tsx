"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Loader2, Sparkles, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/use-toast";

export default function CreateAIQuizPage() {
    const router = useRouter();
    const { toast } = useToast();

    const [topic, setTopic] = useState("");
    const [difficulty, setDifficulty] = useState("Medium");
    const [questionCount, setQuestionCount] = useState([5]);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleGenerate = async () => {
        if (!topic.trim()) {
            toast({
                title: "Topic required",
                description: "Please enter a topic for your quiz.",
                variant: "destructive",
            });
            return;
        }

        setIsGenerating(true);

        try {
            const response = await fetch("/api/quiz/generate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    topic,
                    difficulty,
                    numberOfQuestions: questionCount[0],
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to generate quiz");
            }

            toast({
                title: "Quiz Generated!",
                description: "Your AI quiz has been successfully created.",
            });

            router.push("/dashboard/quizzes");
            router.refresh();
        } catch (error) {
            console.error("Error generating quiz:", error);
            toast({
                title: "Generation Failed",
                description: error instanceof Error ? error.message : "Something went wrong",
                variant: "destructive",
            });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="container mx-auto p-6 max-w-2xl space-y-8">
            <div className="flex items-center space-x-4 mb-8">
                <Link href="/dashboard/quizzes">
                    <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/10">
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                </Link>
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
                        AI Quiz Generator
                    </h1>
                    <p className="text-muted-foreground">
                        Let AI create a personalized quiz for you in seconds.
                    </p>
                </div>
            </div>

            <GlassCard className="p-8 space-y-8 relative overflow-hidden border-purple-500/20">
                {/* Background decoration */}
                <div className="absolute -top-20 -right-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

                <div className="space-y-4 relative z-10">
                    <div className="space-y-2">
                        <Label htmlFor="topic" className="text-lg">What do you want to learn about?</Label>
                        <Input
                            id="topic"
                            placeholder="e.g., Quantum Physics, French Revolution, JavaScript Basics..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            className="bg-black/20 border-white/10 focus:border-purple-500/50 h-12 text-lg"
                            disabled={isGenerating}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                        <div className="space-y-2">
                            <Label>Difficulty Level</Label>
                            <Select
                                value={difficulty}
                                onValueChange={setDifficulty}
                                disabled={isGenerating}
                            >
                                <SelectTrigger className="bg-black/20 border-white/10 h-11">
                                    <SelectValue placeholder="Select difficulty" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Easy">Easy</SelectItem>
                                    <SelectItem value="Medium">Medium</SelectItem>
                                    <SelectItem value="Hard">Hard</SelectItem>
                                    <SelectItem value="Expert">Expert</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Number of Questions: {questionCount[0]}</Label>
                            <div className="h-11 flex items-center px-2">
                                <Slider
                                    value={questionCount}
                                    onValueChange={setQuestionCount}
                                    max={15}
                                    min={3}
                                    step={1}
                                    className="cursor-pointer"
                                    disabled={isGenerating}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-4 relative z-10">
                    <Button
                        onClick={handleGenerate}
                        disabled={isGenerating || !topic.trim()}
                        className="w-full h-14 text-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 transition-all duration-300 shadow-lg shadow-purple-500/25"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Generating Quiz...
                            </>
                        ) : (
                            <>
                                <Sparkles className="mr-2 h-5 w-5" />
                                Generate Quiz
                            </>
                        )}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground mt-4">
                        Powered by Gemini AI. Generation may take up to 10-15 seconds.
                    </p>
                </div>
            </GlassCard>
        </div>
    );
}
