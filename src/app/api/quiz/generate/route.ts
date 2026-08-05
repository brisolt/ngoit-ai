import { NextResponse } from "next/server";
import { createCompleteQuiz } from "@/lib/dal/quizDal";
import { getAuthenticatedUser } from "@/lib/dal";
import { generateQuizJSON } from "@/lib/gemini";

export async function POST(req: Request) {
    try {
        // Authenticate user
        await getAuthenticatedUser();

        // Get request data
        const { topic, difficulty, numberOfQuestions } = await req.json();

        if (!topic) {
            return NextResponse.json({ error: "Topic is required" }, { status: 400 });
        }

        // Generate quiz using Gemini
        const quizData = await generateQuizJSON(topic, numberOfQuestions || 5, difficulty || "Medium");

        // Create quiz in database
        const createdQuiz = await createCompleteQuiz(quizData);

        return NextResponse.json({ success: true, quizId: createdQuiz.id });
    } catch (error: unknown) {
        console.error("Error generating quiz:", error);
        const err = error as Error;

        if (err.message === "Unauthorized") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        return NextResponse.json({ error: err.message || "Failed to generate quiz" }, { status: 500 });
    }
}
