import { getSupabaseClient, getAuthenticatedUser } from "./index";

export interface Quiz {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  category?: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  question_count?: number; // Virtual field
}

export interface QuizQuestion {
  id: string;
  quiz_id: string;
  text: string;
  image_url?: string;
  question_type: 'multiple_choice' | 'true_false' | 'short_answer';
  position: number;
  created_at: string;
  updated_at: string;
}

export interface AnswerOption {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface QuizResult {
  id: string;
  user_id: string;
  quiz_id: string;
  score: number;
  max_score: number;
  duration_ms: number;
  completed_at: string;
  created_at: string;
}

export interface QuizAnswerResponse {
  id: string;
  result_id: string;
  question_id: string;
  user_answer: string;
  is_correct: boolean;
  created_at: string;
}

export interface QuestionWithOptions extends QuizQuestion {
  options: AnswerOption[];
}

export interface QuizWithQuestions extends Quiz {
  questions: QuestionWithOptions[];
}

// Quiz functions
export async function getQuizzes(): Promise<Quiz[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("quizzes")
    .select("*, question_count:quiz_questions(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching quizzes:", error);
    throw new Error("Failed to fetch quizzes");
  }

  // Process the counted questions
  return data.map(quiz => ({
    ...quiz,
    question_count: quiz.question_count?.[0]?.count || 0
  }));
}

export async function getQuizById(quizId: string): Promise<Quiz | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("quizzes")
    .select("*, question_count:quiz_questions(count)")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Quiz not found
      return null;
    }
    console.error("Error fetching quiz:", error);
    throw new Error("Failed to fetch quiz");
  }

  return {
    ...data,
    question_count: data.question_count?.[0]?.count || 0
  };
}

export async function createQuiz(title: string, description?: string, category?: string): Promise<Quiz> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("quizzes")
    .insert({
      user_id: user.id,
      title,
      description,
      category,
      is_public: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating quiz:", error);
    throw new Error("Failed to create quiz");
  }

  return {
    ...data,
    question_count: 0
  };
}

export async function updateQuiz(quizId: string, updates: Partial<Quiz>): Promise<Quiz> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existingQuiz } = await supabase
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();

  if (!existingQuiz) {
    throw new Error("Quiz not found or access denied");
  }

  // Remove fields that shouldn't be updated directly
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, user_id, question_count, created_at, ...updateData } = updates;

  const { data, error } = await supabase
    .from("quizzes")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", quizId)
    .select()
    .single();

  if (error) {
    console.error("Error updating quiz:", error);
    throw new Error("Failed to update quiz");
  }

  return data;
}

export async function deleteQuiz(quizId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existingQuiz } = await supabase
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();

  if (!existingQuiz) {
    throw new Error("Quiz not found or access denied");
  }

  // Delete all related data
  // The deletion of questions and options is handled through SQL cascade constraints
  const { error } = await supabase
    .from("quizzes")
    .delete()
    .eq("id", quizId);

  if (error) {
    console.error("Error deleting quiz:", error);
    throw new Error("Failed to delete quiz");
  }

  return true;
}

// Question functions
export async function getQuizQuestions(quizId: string): Promise<QuestionWithOptions[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify quiz ownership
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();

  if (!quiz) {
    throw new Error("Quiz not found or access denied");
  }

  // Get questions with answer options
  const { data, error } = await supabase
    .from("quiz_questions")
    .select(`
      *,
      options:quiz_answer_options(*)
    `)
    .eq("quiz_id", quizId)
    .order("position", { ascending: true });

  if (error) {
    console.error("Error fetching quiz questions:", error);
    throw new Error("Failed to fetch quiz questions");
  }

  // Sort options by position
  return data.map(question => ({
    ...question,
    options: question.options ? [...question.options].sort((a, b) => a.position - b.position) : []
  }));
}

export async function getQuestionById(questionId: string): Promise<QuestionWithOptions | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("quiz_questions")
    .select(`
      *,
      quiz:quizzes!inner(*),
      options:quiz_answer_options(*)
    `)
    .eq("id", questionId)
    .eq("quiz.user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Question not found
      return null;
    }
    console.error("Error fetching question:", error);
    throw new Error("Failed to fetch question");
  }

  // Sort options by position
  return {
    ...data,
    options: data.options ? [...data.options].sort((a, b) => a.position - b.position) : []
  };
}

export async function createQuestion(
  quizId: string,
  text: string,
  questionType: QuizQuestion['question_type'],
  options: { text: string; isCorrect: boolean }[],
  imageUrl?: string
): Promise<QuestionWithOptions> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify quiz ownership
  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id")
    .eq("id", quizId)
    .eq("user_id", user.id)
    .single();

  if (!quiz) {
    throw new Error("Quiz not found or access denied");
  }

  // Get the highest position to add the new question at the end
  const { data: lastQuestion } = await supabase
    .from("quiz_questions")
    .select("position")
    .eq("quiz_id", quizId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  const nextPosition = lastQuestion ? lastQuestion.position + 1 : 0;

  // Create question
  const { data: question, error: questionError } = await supabase
    .from("quiz_questions")
    .insert({
      quiz_id: quizId,
      text,
      question_type: questionType,
      image_url: imageUrl,
      position: nextPosition,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (questionError) {
    console.error("Error creating question:", questionError);
    throw new Error("Failed to create question");
  }

  // Create options
  const optionsToInsert = options.map((option, index) => ({
    question_id: question.id,
    text: option.text,
    is_correct: option.isCorrect,
    position: index,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }));

  const { data: createdOptions, error: optionsError } = await supabase
    .from("quiz_answer_options")
    .insert(optionsToInsert)
    .select();

  if (optionsError) {
    console.error("Error creating answer options:", optionsError);
    
    // Clean up the question if options creation fails
    await supabase
      .from("quiz_questions")
      .delete()
      .eq("id", question.id);
      
    throw new Error("Failed to create answer options");
  }

  return {
    ...question,
    options: createdOptions
  };
}

export async function updateQuestion(
  questionId: string,
  updates: {
    text?: string;
    question_type?: QuizQuestion['question_type'];
    image_url?: string | null;
  }
): Promise<QuestionWithOptions> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existing } = await supabase
    .from("quiz_questions")
    .select("id, quiz:quizzes!inner(user_id)")
    .eq("id", questionId)
    .eq("quiz.user_id", user.id)
    .single();

  if (!existing) {
    throw new Error("Question not found or access denied");
  }

  // Update question
  const { data, error } = await supabase
    .from("quiz_questions")
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq("id", questionId)
    .select(`
      *,
      options:quiz_answer_options(*)
    `)
    .single();

  if (error) {
    console.error("Error updating question:", error);
    throw new Error("Failed to update question");
  }

  // Sort options by position
  return {
    ...data,
    options: data.options ? [...data.options].sort((a, b) => a.position - b.position) : []
  };
}

export async function deleteQuestion(questionId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existing } = await supabase
    .from("quiz_questions")
    .select("id, quiz:quizzes!inner(user_id)")
    .eq("id", questionId)
    .eq("quiz.user_id", user.id)
    .single();

  if (!existing) {
    throw new Error("Question not found or access denied");
  }

  // Delete question (options will be deleted via cascade)
  const { error } = await supabase
    .from("quiz_questions")
    .delete()
    .eq("id", questionId);

  if (error) {
    console.error("Error deleting question:", error);
    throw new Error("Failed to delete question");
  }

  return true;
}

// Answer option functions
export async function updateAnswerOption(
  optionId: string,
  updates: {
    text?: string;
    is_correct?: boolean;
  }
): Promise<AnswerOption> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existing } = await supabase
    .from("quiz_answer_options")
    .select("id, question:quiz_questions!inner(quiz:quizzes!inner(user_id))")
    .eq("id", optionId)
    .eq("question.quiz.user_id", user.id)
    .single();

  if (!existing) {
    throw new Error("Answer option not found or access denied");
  }

  // Update option
  const { data, error } = await supabase
    .from("quiz_answer_options")
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq("id", optionId)
    .select()
    .single();

  if (error) {
    console.error("Error updating answer option:", error);
    throw new Error("Failed to update answer option");
  }

  return data;
}

export async function reorderAnswerOptions(
  questionId: string,
  optionIds: string[]
): Promise<AnswerOption[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify question ownership
  const { data: question } = await supabase
    .from("quiz_questions")
    .select("id, quiz:quizzes!inner(user_id)")
    .eq("id", questionId)
    .eq("quiz.user_id", user.id)
    .single();

  if (!question) {
    throw new Error("Question not found or access denied");
  }

  // Update position for each option
  const updates = optionIds.map((optionId, index) => 
    supabase
      .from("quiz_answer_options")
      .update({ position: index })
      .eq("id", optionId)
      .eq("question_id", questionId)
  );

  try {
    await Promise.all(updates);
    
    // Fetch updated options
    const { data, error } = await supabase
      .from("quiz_answer_options")
      .select("*")
      .eq("question_id", questionId)
      .order("position", { ascending: true });
      
    if (error) {
      throw error;
    }
    
    return data;
  } catch (error) {
    console.error("Error reordering options:", error);
    throw new Error("Failed to reorder answer options");
  }
}

// Quiz results functions
export async function saveQuizResult(
  quizId: string,
  score: number,
  maxScore: number,
  durationMs: number,
  answers: { questionId: string; userAnswer: string; isCorrect: boolean }[]
): Promise<QuizResult> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const timestamp = new Date().toISOString();

  // Create quiz result
  const { data: result, error: resultError } = await supabase
    .from("quiz_results")
    .insert({
      user_id: user.id,
      quiz_id: quizId,
      score,
      max_score: maxScore,
      duration_ms: durationMs,
      completed_at: timestamp,
      created_at: timestamp
    })
    .select()
    .single();

  if (resultError) {
    console.error("Error saving quiz result:", resultError);
    throw new Error("Failed to save quiz result");
  }

  // Save user responses
  if (answers.length > 0) {
    const answersToInsert = answers.map(answer => ({
      result_id: result.id,
      question_id: answer.questionId,
      user_answer: answer.userAnswer,
      is_correct: answer.isCorrect,
      created_at: timestamp
    }));

    const { error: responsesError } = await supabase
      .from("quiz_answer_responses")
      .insert(answersToInsert);

    if (responsesError) {
      console.error("Error saving quiz responses:", responsesError);
      throw new Error("Failed to save quiz responses");
    }
  }

  return result;
}

export async function getQuizResults(quizId?: string): Promise<QuizResult[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  let query = supabase
    .from("quiz_results")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (quizId) {
    query = query.eq("quiz_id", quizId);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching quiz results:", error);
    throw new Error("Failed to fetch quiz results");
  }

  return data;
}

export async function getQuizResultById(resultId: string): Promise<QuizResult | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("quiz_results")
    .select("*")
    .eq("id", resultId)
    .eq("user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Result not found
      return null;
    }
    console.error("Error fetching quiz result:", error);
    throw new Error("Failed to fetch quiz result");
  }

  return data;
}

export async function getQuizResultResponses(resultId: string): Promise<QuizAnswerResponse[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify result ownership
  const { data: result } = await supabase
    .from("quiz_results")
    .select("id")
    .eq("id", resultId)
    .eq("user_id", user.id)
    .single();

  if (!result) {
    throw new Error("Quiz result not found or access denied");
  }

  const { data, error } = await supabase
    .from("quiz_answer_responses")
    .select("*")
    .eq("result_id", resultId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching quiz responses:", error);
    throw new Error("Failed to fetch quiz responses");
  }

  return data;
}

// Add function to create a quiz with questions in one call
export async function createCompleteQuiz(data: {
  title: string;
  description?: string;
  category?: string;
  questions: {
    text: string;
    question_type: QuizQuestion['question_type'];
    options: { text: string; isCorrect: boolean }[];
    image_url?: string;
  }[];
}): Promise<QuizWithQuestions> {
  const { title, description, category, questions } = data;
  
  // Create the quiz first
  const quiz = await createQuiz(title, description, category);
  
  // Add all questions
  const createdQuestions = [];
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    try {
      const createdQuestion = await createQuestion(
        quiz.id,
        q.text,
        q.question_type,
        q.options,
        q.image_url
      );
      createdQuestions.push(createdQuestion);
    } catch (error) {
      console.error(`Error creating question ${i}:`, error);
      throw new Error(`Error Creating Question ${i + 1}: ${(error as Error).message}`);
    }
  }
  
  return {
    ...quiz,
    questions: createdQuestions
  };
}

// Alias for getQuizzes to match the function name used in the route
export async function getUserQuizzes(): Promise<Quiz[]> {
  return getQuizzes();
}