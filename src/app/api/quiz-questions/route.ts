import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

interface QuizQuestion {
  id: string;
  quiz_id: string;
  text: string;
  image_url?: string;
  question_type: string;
  position: number;
  created_at: string;
  updated_at: string;
}

interface AnswerOption {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

type QuestionResponse = { 
  question: QuizQuestion & { options?: AnswerOption[] } 
} | { 
  questions: Array<QuizQuestion & { options?: AnswerOption[] }> 
};

type ErrorResponse = { error: string };

// GET endpoint to fetch questions with their answer options
export const GET = withAuth<QuestionResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const questionId = url.searchParams.get('questionId');
    const quizId = url.searchParams.get('quizId');
    
    if (!questionId && !quizId) {
      return NextResponse.json({ error: "Either questionId or quizId is required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    // First, make sure the user has access to the quiz
    let quizAccessible = false;
    
    if (quizId) {
      const { data: quiz } = await supabase
        .from('quizzes')
        .select('id')
        .eq('id', quizId)
        .eq('user_id', user.id)
        .single();
      
      quizAccessible = !!quiz;
    } else if (questionId) {
      const { data: question } = await supabase
        .from('quiz_questions')
        .select('quiz_id')
        .eq('id', questionId)
        .single();
      
      if (question) {
        const { data: quiz } = await supabase
          .from('quizzes')
          .select('id')
          .eq('id', question.quiz_id)
          .eq('user_id', user.id)
          .single();
        
        quizAccessible = !!quiz;
      }
    }
    
    if (!quizAccessible) {
      return NextResponse.json({ error: "Quiz not found or access denied" }, { status: 404 });
    }
    
    if (questionId) {
      // Fetch a specific question with its options
      const { data: question, error: questionError } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('id', questionId)
        .single();
        
      if (questionError || !question) {
        return NextResponse.json({ error: "Question not found" }, { status: 404 });
      }
      
      // Fetch options for this question
      const { data: options, error: optionsError } = await supabase
        .from('quiz_answer_options')
        .select('*')
        .eq('question_id', questionId)
        .order('position', { ascending: true });
        
      if (optionsError) {
        console.error("Error fetching options:", optionsError);
        return NextResponse.json({ error: "Failed to fetch answer options" }, { status: 500 });
      }
      
      return NextResponse.json({ 
        question: { 
          ...question,
          options: options || []
        } 
      });
    } else {
      // Fetch all questions for a quiz
      const { data: questions, error: questionsError } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('quiz_id', quizId)
        .order('position', { ascending: true });
        
      if (questionsError) {
        console.error("Error fetching questions:", questionsError);
        return NextResponse.json({ error: "Failed to fetch questions" }, { status: 500 });
      }
      
      // For each question, fetch its options
      const questionsWithOptions = await Promise.all(
        questions.map(async (question) => {
          const { data: options } = await supabase
            .from('quiz_answer_options')
            .select('*')
            .eq('question_id', question.id)
            .order('position', { ascending: true });
            
          return {
            ...question,
            options: options || []
          };
        })
      );
      
      return NextResponse.json({ questions: questionsWithOptions });
    }
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});

// POST endpoint to create a new question with options
export const POST = withAuth<QuestionResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();
    const { 
      quiz_id, 
      text, 
      image_url, 
      question_type = 'multiple-choice',
      position = 0,
      options = []
    } = body;
    
    if (!quiz_id || !text) {
      return NextResponse.json({ error: "Quiz ID and question text are required" }, { status: 400 });
    }
    
    if (!Array.isArray(options) || options.length === 0) {
      return NextResponse.json({ error: "At least one answer option is required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Verify quiz ownership
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('id')
      .eq('id', quiz_id)
      .eq('user_id', user.id)
      .single();
      
    if (quizError || !quiz) {
      return NextResponse.json({ error: "Quiz not found or access denied" }, { status: 404 });
    }
    
    // Create the question
    const { data: question, error: questionError } = await supabase
      .from('quiz_questions')
      .insert({
        quiz_id,
        text,
        image_url: image_url || null,
        question_type,
        position,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
      
    if (questionError || !question) {
      console.error("Error creating question:", questionError);
      return NextResponse.json({ error: "Failed to create question" }, { status: 500 });
    }
    
    // Create answer options
    const optionsToInsert = options.map((option: any, index: number) => ({
      question_id: question.id,
      text: option.text,
      is_correct: option.is_correct || false,
      position: index,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));
    
    const { data: createdOptions, error: optionsError } = await supabase
      .from('quiz_answer_options')
      .insert(optionsToInsert)
      .select();
      
    if (optionsError) {
      console.error("Error creating options:", optionsError);
      // Attempt to roll back the question creation
      await supabase.from('quiz_questions').delete().eq('id', question.id);
      return NextResponse.json({ error: "Failed to create answer options" }, { status: 500 });
    }
    
    return NextResponse.json({ 
      question: {
        ...question,
        options: createdOptions
      }
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});

// PATCH endpoint to update a question and its options
export const PATCH = withAuth<QuestionResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();
    const { 
      id, 
      text, 
      image_url, 
      question_type,
      position,
      options = []
    } = body;
    
    if (!id) {
      return NextResponse.json({ error: "Question ID is required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get the question to verify ownership
    const { data: question, error: questionError } = await supabase
      .from('quiz_questions')
      .select('quiz_id')
      .eq('id', id)
      .single();
      
    if (questionError || !question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    
    // Verify quiz ownership
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('id')
      .eq('id', question.quiz_id)
      .eq('user_id', user.id)
      .single();
      
    if (quizError || !quiz) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    
    // Update question
    const updateData: Record<string, any> = {
      updated_at: new Date().toISOString()
    };
    
    if (text !== undefined) updateData.text = text;
    if (image_url !== undefined) updateData.image_url = image_url;
    if (question_type !== undefined) updateData.question_type = question_type;
    if (position !== undefined) updateData.position = position;
    
    const { data: updatedQuestion, error: updateError } = await supabase
      .from('quiz_questions')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (updateError) {
      console.error("Error updating question:", updateError);
      return NextResponse.json({ error: "Failed to update question" }, { status: 500 });
    }
    
    // Handle options updates if provided
    if (Array.isArray(options) && options.length > 0) {
      // First, get existing options to determine what to update/create/delete
      const { data: existingOptions } = await supabase
        .from('quiz_answer_options')
        .select('id')
        .eq('question_id', id);
      
      const existingOptionIds = new Set(existingOptions?.map(o => o.id) || []);
      
      // Process each option
      for (let i = 0; i < options.length; i++) {
        const option = options[i];
        
        if (option.id && existingOptionIds.has(option.id)) {
          // Update existing option
          await supabase
            .from('quiz_answer_options')
            .update({
              text: option.text,
              is_correct: option.is_correct || false,
              position: i,
              updated_at: new Date().toISOString()
            })
            .eq('id', option.id)
            .eq('question_id', id);
            
          existingOptionIds.delete(option.id);
        } else if (!option.id) {
          // Create new option
          await supabase
            .from('quiz_answer_options')
            .insert({
              question_id: id,
              text: option.text,
              is_correct: option.is_correct || false,
              position: i,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
        }
      }
      
      // Delete any remaining options not in the updated list
      if (existingOptionIds.size > 0) {
        await supabase
          .from('quiz_answer_options')
          .delete()
          .in('id', Array.from(existingOptionIds));
      }
    }
    
    // Fetch updated question with options
    const { data: refreshedQuestion } = await supabase
      .from('quiz_questions')
      .select('*')
      .eq('id', id)
      .single();
      
    const { data: refreshedOptions } = await supabase
      .from('quiz_answer_options')
      .select('*')
      .eq('question_id', id)
      .order('position', { ascending: true });
      
    return NextResponse.json({ 
      question: {
        ...refreshedQuestion,
        options: refreshedOptions || []
      }
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});

// DELETE endpoint to remove a question and its options
export const DELETE = withAuth<{ success: boolean } | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: "Question ID is required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get the question to verify ownership
    const { data: question, error: questionError } = await supabase
      .from('quiz_questions')
      .select('quiz_id')
      .eq('id', id)
      .single();
      
    if (questionError || !question) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }
    
    // Verify quiz ownership
    const { data: quiz, error: quizError } = await supabase
      .from('quizzes')
      .select('id')
      .eq('id', question.quiz_id)
      .eq('user_id', user.id)
      .single();
      
    if (quizError || !quiz) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }
    
    // Delete all answer options first
    await supabase
      .from('quiz_answer_options')
      .delete()
      .eq('question_id', id);
      
    // Delete the question
    const { error: deleteError } = await supabase
      .from('quiz_questions')
      .delete()
      .eq('id', id);
      
    if (deleteError) {
      console.error("Error deleting question:", deleteError);
      return NextResponse.json({ error: "Failed to delete question" }, { status: 500 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}); 