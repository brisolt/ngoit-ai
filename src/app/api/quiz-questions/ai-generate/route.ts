import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { generateQuizQuestions } from "@/lib/gemini";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";
import { estimateTokenUsage, hasSufficientTokens, logTokenUsage } from "@/lib/tokens-utils";

type QuizGenerationRequest = {
  quiz_id: string;
  topic: string;
  content?: string;
  numberOfQuestions?: number;
  aiInstructions?: string;
};

type QuizGenerationResponse = {
  questions: Array<{
    text: string;
    options: Array<{
      text: string;
      is_correct: boolean;
    }>;
  }>;
};

type ErrorResponse = { error: string; insufficientTokens?: boolean };

// Word count utility function
function countWords(text: string): number {
  return text?.trim().split(/\s+/).length || 0;
}

// Utility function to parse AI-generated quiz questions
function parseGeneratedQuestions(text: string): QuizGenerationResponse["questions"] {
  console.log("Parsing generated questions:", text);
  
  const questions: QuizGenerationResponse["questions"] = [];
  // Improve the regex to handle different question formats (with or without "Question" prefix)
  const questionBlocks = text.split(/\n*(?:Question |QUESTION )?(\d+)[:\.]\s*/).filter(block => block.trim());
  
  // Skip entries that are just numbers (from the regex capture group)
  const filteredBlocks = [];
  for (let i = 0; i < questionBlocks.length; i++) {
    // Skip standalone numbers that appear from the regex capture
    if (!isNaN(Number(questionBlocks[i])) && i + 1 < questionBlocks.length) {
      filteredBlocks.push(questionBlocks[i + 1]);
      i++; // Skip the next item since we're handling it now
    } else if (questionBlocks[i].length > 10) {
      // Only include substantial blocks (avoid small fragments)
      filteredBlocks.push(questionBlocks[i]);
    }
  }
  
  for (const block of filteredBlocks) {
    try {
      // Extract the question text - improved to handle multiline questions
      const lines = block.trim().split('\n');
      let questionText = lines[0].trim();
      
      // If the first line is very short, it might be part of a multi-line question
      if (questionText.length < 10 && lines.length > 1) {
        // Find the line where options start
        const optionStartIndex = lines.findIndex(line => 
          /^[A-D][\)\.]/.test(line.trim()) || /^[1-4][\)\.]/.test(line.trim())
        );
        
        if (optionStartIndex > 0) {
          // Combine all lines before options as the question text
          questionText = lines.slice(0, optionStartIndex).join(' ').trim();
        }
      }
      
      if (!questionText) continue;
      
      const options: { text: string; is_correct: boolean }[] = [];
      
      // Extract options - look for A), B), C), D) pattern or 1), 2), 3), 4) pattern
      const optionRegex = /(?:^|\n)([A-D][\)\.])\s*(.*?)(?=\n[A-D][\)\.]|\n\d[\)\.]|$)/g;
      const numericOptionRegex = /(?:^|\n)(\d[\)\.])\s*(.*?)(?=\n[A-D][\)\.]|\n\d[\)\.]|$)/g;
      
      let optionMatches = Array.from(block.match(optionRegex) || []).map(m => {
        const match = /([A-D][\)\.])\s*(.*)/g.exec(m);
        return match ? [m, match[1], match[2]] : null;
      }).filter(Boolean) as any[];
      
      // If A-D pattern didn't work, try numeric pattern
      if (optionMatches.length < 2) {
        optionMatches = Array.from(block.match(numericOptionRegex) || []).map(m => {
          const match = /(\d[\)\.])\s*(.*)/g.exec(m);
          return match ? [m, match[1], match[2]] : null;
        }).filter(Boolean) as any[];
      }
      
      for (const match of optionMatches) {
        if (match[2]) {
          const optionText = match[2].trim();
          const isCorrect = 
            optionText.toLowerCase().includes("(correct)") || 
            optionText.toLowerCase().includes("[correct]") ||
            // Also check for "*" marking or "✓" marking sometimes used by AI
            optionText.startsWith("*") ||
            optionText.includes("✓");
          
          // Clean up the option text by removing the correct markers
          const cleanText = optionText
            .replace(/\(correct\)/i, '')
            .replace(/\[correct\]/i, '')
            .replace(/^\*/, '')
            .replace(/✓/, '')
            .trim();
          
          options.push({
            text: cleanText,
            is_correct: isCorrect
          });
        }
      }
      
      // If we still couldn't identify a correct answer, try to find explicit correct answer notation
      if (options.length >= 2 && !options.some(o => o.is_correct)) {
        // Look for "Correct answer: X" or "Answer: X" patterns
        const correctMatch = block.match(/(?:Correct answer|Answer):\s*([A-D]|\d+)/i);
        if (correctMatch && correctMatch[1]) {
          let correctLetter = correctMatch[1].toUpperCase();
          
          // Convert numeric answers (1,2,3,4) to letters (A,B,C,D)
          const correctIndex = 
            /\d+/.test(correctLetter) 
              ? parseInt(correctLetter) - 1
              : correctLetter.charCodeAt(0) - 65; // A=0, B=1, etc.
              
          if (correctIndex >= 0 && correctIndex < options.length) {
            options[correctIndex].is_correct = true;
          }
        }
      }
      
      // If we still don't have a correct answer, set the first option as correct
      if (options.length >= 2 && !options.some(o => o.is_correct)) {
        options[0].is_correct = true;
        console.log("Warning: No correct answer identified, setting first option as correct");
      }
      
      // Only add the question if we have at least 2 options
      if (options.length >= 2) {
        questions.push({
          text: questionText,
          options: options
        });
      } else {
        console.log(`Skipping question with insufficient options: "${questionText}"`);
      }
    } catch (error) {
      console.error("Error parsing question block:", error);
    }
  }
  
  return questions;
}

export async function POST(req: NextRequest) {
  try {
    // Get authenticated user
    const user = await getAuthenticatedUserFromRequest();
    
    const body = await req.json() as QuizGenerationRequest;
    const { quiz_id, topic, content, numberOfQuestions = 5, aiInstructions } = body;
    
    if (!quiz_id || !topic) {
      return NextResponse.json({ error: "Quiz ID and topic are required" }, { status: 400 });
    }
    
    // Check word count limit for content
    const WORD_LIMIT = 1500;
    const contentWordCount = content ? countWords(content) : 0;
    
    if (content && contentWordCount > WORD_LIMIT) {
      return NextResponse.json({ 
        error: `Source content exceeds the ${WORD_LIMIT} word limit. Your content contains ${contentWordCount} words. Please reduce the length of your text.` 
      }, { status: 400 });
    }
    
    // Adjust the number of questions based on content length if content is provided
    let adjustedQuestionCount = numberOfQuestions;
    if (content) {
      // For content-based quizzes, we'll use a ratio of ~75 words per question
      const maxQuestionsFromContent = Math.max(3, Math.floor(contentWordCount / 75));
      adjustedQuestionCount = Math.min(numberOfQuestions, maxQuestionsFromContent);
      
      if (adjustedQuestionCount < numberOfQuestions) {
        console.log(`Adjusted question count from ${numberOfQuestions} to ${adjustedQuestionCount} based on content length`);
      }
    } else {
      // For topic-based quizzes (no content), cap at 10 questions
      adjustedQuestionCount = Math.min(numberOfQuestions, 10);
    }
    
    // Estimate token usage
    const estimatedTokens = estimateTokenUsage('quiz', 
      content ? content.length : topic.length * 3, // If no content, use topic length with a multiplier
      { numQuestions: adjustedQuestionCount }
    );
    
    // Check if user has sufficient tokens
    const hasTokens = await hasSufficientTokens(user.id, estimatedTokens);
    if (!hasTokens) {
      return NextResponse.json({ 
        error: 'Insufficient tokens to generate quiz questions. Please upgrade your plan or wait for your next token refill.',
        insufficientTokens: true
      }, { status: 403 });
    }
    
    // Fixed cookie handling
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
    
    console.log(`Generating ${adjustedQuestionCount} quiz questions with Gemini for topic: ${topic}`);
    
    let generatedText = '';
    let actualTokensUsed = estimatedTokens; // Default to estimated if we can't get actual
    let parsedQuestions: QuizGenerationResponse["questions"] = [];
    let attempts = 0;
    const MAX_ATTEMPTS = 2;
    
    while (parsedQuestions.length < 2 && attempts < MAX_ATTEMPTS) {
      attempts++;
      
      try {
        // Add a note about the retry attempt
        const attemptMsg = attempts > 1 ? `\n\nIMPORTANT: This is attempt #${attempts}. The previous response had formatting issues. Please ensure strict adherence to the specified format.` : '';
        
        // Generate questions
        generatedText = await generateQuizQuestions(
          topic, 
          adjustedQuestionCount, 
          content,
          { 
            customInstructions: `${aiInstructions || ''}${attemptMsg}`,
            temperature: attempts === 1 ? 0.5 : 0.3  // Lower temperature on retry for more consistent output
          }
        );
        
        // Parse the generated questions
        parsedQuestions = parseGeneratedQuestions(generatedText);
        
        if (parsedQuestions.length >= 2) {
          // Success! Log token usage
          await logTokenUsage(user.id, 'quiz', actualTokensUsed, 'completed', {
            wordCount: contentWordCount,
            questionCount: adjustedQuestionCount,
            estimatedTokens,
            attempts
          });
          
          console.log(`Successfully generated ${parsedQuestions.length} quiz questions on attempt ${attempts}`);
          return NextResponse.json({ questions: parsedQuestions });
        } else {
          console.warn(`Generated text did not parse into valid questions on attempt ${attempts}. Retrying...`);
        }
      } catch (error) {
        console.error(`Error on attempt ${attempts} generating quiz questions with Gemini:`, error);
        
        if (attempts >= MAX_ATTEMPTS) {
          // Log failed token usage with a smaller amount on final failure
          await logTokenUsage(user.id, 'quiz', Math.floor(estimatedTokens * 0.5), 'failed', {
            wordCount: contentWordCount,
            questionCount: adjustedQuestionCount,
            estimatedTokens,
            error: error instanceof Error ? error.message : 'Unknown error',
            attempts
          });
          
          return NextResponse.json({ 
            error: "Failed to generate quiz questions after multiple attempts. Please try again with a different topic or content." 
          }, { status: 500 });
        }
        // Otherwise continue to next attempt
      }
    }
    
    // If we get here, we've exhausted our attempts without success
    console.error("Failed to parse any valid questions after multiple attempts");
      
    // Log partial token usage
    await logTokenUsage(user.id, 'quiz', Math.floor(estimatedTokens * 0.5), 'failed', {
      wordCount: contentWordCount,
      questionCount: 0,
      estimatedTokens,
      error: 'Failed to parse questions from response after multiple attempts',
      attempts
    });
    
    return NextResponse.json({ 
      error: "Failed to generate valid quiz questions. Please try with a different topic or simpler content." 
    }, { status: 500 });
    
  } catch (error) {
    console.error("Error generating quiz questions:", error);
    
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    return NextResponse.json({ 
      error: "An unexpected error occurred while generating questions" 
    }, { status: 500 });
  }
} 