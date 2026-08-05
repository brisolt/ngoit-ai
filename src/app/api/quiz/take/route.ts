import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/dal";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";

// Define response types
type QuizResponse = { 
  quiz: { 
    id: string; 
    title: string; 
    description: string; 
    questions: any[]; 
  } 
};
type ErrorResponse = { error: string };

// GET endpoint to fetch a quiz with its questions and answers for taking
export const GET = withAuth<QuizResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const quizId = url.searchParams.get('id');
    
    if (!quizId) {
      return NextResponse.json({ error: "Quiz ID is required" }, { status: 400 });
    }
    
    const supabase = await getSupabaseClient();
    
    // First check if the quiz exists and belongs to the user
    const { data: quiz, error: quizError } = await supabase
      .from("quiz")
      .select("*")
      .eq("id", quizId)
      .eq("user_id", user.id)
      .single();
      
    if (quizError || !quiz) {
      return NextResponse.json({ error: "Quiz not found or access denied" }, { status: 404 });
    }
    
    // Get questions for the quiz
    const { data: questions, error: questionsError } = await supabase
      .from("question")
      .select("*")
      .eq("quiz_id", quizId);
      
    if (questionsError) {
      return NextResponse.json({ error: "Failed to fetch questions" }, { status: 500 });
    }
    
    // Get answers for each question
    const questionsWithOptions = await Promise.all(
      questions.map(async (question) => {
        const { data: options, error: optionsError } = await supabase
          .from("answer")
          .select("*")
          .eq("question_id", question.id);
          
        if (optionsError) {
          console.error("Error fetching options:", optionsError);
          return { ...question, options: [] };
        }
        
        return {
          id: question.id,
          question: question.text,
          options: options.map(o => ({
            id: o.id,
            text: o.answer_text,
            isCorrect: o.is_correct
          }))
        };
      })
    );
    
    return NextResponse.json({
      quiz: {
        id: quiz.id,
        title: quiz.title,
        description: quiz.description,
        questions: questionsWithOptions
      }
    });
  } catch (error) {
    console.error("Error fetching quiz:", error);
    return NextResponse.json({ error: "Failed to fetch quiz" }, { status: 500 });
  }
}); 