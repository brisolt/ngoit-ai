import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

// Initialize the Google Generative AI with your API key
const GEMINI_TOKEN = process.env.GEMINI_TOKEN;
const genAI = new GoogleGenerativeAI(GEMINI_TOKEN || '');

// Default models - Using correct model names that are actually supported by the API
const TEXT_MODEL = 'gemini-2.0-flash';
const CHAT_MODEL = 'gemini-2.0-flash';
const SUMMARIZE_MODEL = 'gemini-2.0-flash';

// Safety settings to prevent harmful content
const safetySettings = [
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  },
];

// Rate limiting helper
const rateLimiter = {
  lastRequestTime: 0,
  minDelay: 1000, // 1 second minimum between requests
  requestCount: 0,
  maxRequestsPerMinute: 10,
  resetTime: Date.now(),

  async checkRateLimit() {
    const now = Date.now();

    // Reset counter after a minute
    if (now - this.resetTime > 60000) {
      this.requestCount = 0;
      this.resetTime = now;
    }

    // Check if we've hit the rate limit
    if (this.requestCount >= this.maxRequestsPerMinute) {
      throw new Error('Rate limit exceeded. Please try again later.');
    }

    // Ensure minimum delay between requests
    const timeSinceLastRequest = now - this.lastRequestTime;
    if (timeSinceLastRequest < this.minDelay) {
      await new Promise(resolve => setTimeout(resolve, this.minDelay - timeSinceLastRequest));
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }
};

/**
 * Generate text using Gemini API
 */
export async function generateText(prompt: string, options?: {
  temperature?: number;
  maxOutputTokens?: number;
  model?: string;
}): Promise<string> {
  try {
    if (!GEMINI_TOKEN) {
      throw new Error('Gemini API token not configured');
    }

    // Check rate limit
    await rateLimiter.checkRateLimit();

    // Log the API call to track usage
    console.log(`Gemini API call: generateText with model ${options?.model || TEXT_MODEL}`);

    const model = genAI.getGenerativeModel({
      model: options?.model || TEXT_MODEL,
      safetySettings,
      generationConfig: {
        temperature: options?.temperature || 0.7,
        maxOutputTokens: options?.maxOutputTokens || 800,
      }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text();
  } catch (error) {
    console.error('Error generating text with Gemini:', error);
    if (error instanceof Error && error.message.includes('Rate limit')) {
      return "I'm processing too many requests right now. Please try again in a moment.";
    }
    return "I'm having trouble connecting to my knowledge base. Let me respond with what I know: " +
      generateFallbackResponse(prompt);
  }
}

/**
 * Create a chat session with Gemini
 */
export async function createChatSession(systemPrompt?: string) {
  if (!GEMINI_TOKEN) {
    throw new Error('Gemini API token not configured');
  }

  try {
    // Check rate limit
    await rateLimiter.checkRateLimit();

    // Log the API call
    console.log(`Gemini API call: createChatSession with model ${CHAT_MODEL}`);

    const model = genAI.getGenerativeModel({
      model: CHAT_MODEL,
      safetySettings,
    });

    // Initialize chat
    const chat = model.startChat({
      history: systemPrompt ? [{
        role: 'user',
        parts: [{ text: systemPrompt }],
      }] : [],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 800,
      },
    });

    return chat;
  } catch (error) {
    console.error('Error creating chat session:', error);
    throw error;
  }
}

/**
 * Generate a chat response using the full conversation history
 * This avoids relying on the Gemini chat session's internal state
 * and ensures we explicitly pass all conversation context each time
 */
export async function generateChatResponse(
  messages: { role: string; content: string }[],
  options?: {
    temperature?: number;
    maxOutputTokens?: number;
  }
): Promise<string> {
  try {
    if (!GEMINI_TOKEN) {
      throw new Error('Gemini API token not configured');
    }

    // Check rate limit
    await rateLimiter.checkRateLimit();

    // Log the API call
    console.log(`Gemini API call: generateChatResponse with model ${CHAT_MODEL}`);

    const model = genAI.getGenerativeModel({
      model: CHAT_MODEL,
      safetySettings,
      generationConfig: {
        temperature: options?.temperature || 0.7,
        maxOutputTokens: options?.maxOutputTokens || 800,
      }
    });

    // Format messages for Gemini API
    const history = messages.map(msg => {
      // For Gemini API, 'user' and 'assistant' roles are valid
      // System messages should be included as user messages
      const role = msg.role === 'system' ? 'user' : msg.role;
      return {
        role: role,
        parts: [{ text: msg.content }]
      };
    });

    // Create a fresh chat with the full history
    const chat = model.startChat({
      history: history.slice(0, -1), // Exclude the last message, which is the current user query
      generationConfig: {
        temperature: options?.temperature || 0.7,
        maxOutputTokens: options?.maxOutputTokens || 800,
      }
    });

    // Send the current message (the last one in the array)
    const lastMessage = messages[messages.length - 1];
    const result = await chat.sendMessage(lastMessage.content);
    const response = result.response;

    return response.text();
  } catch (error) {
    console.error('Error generating chat response:', error);

    if (error instanceof Error && error.message.includes('Rate limit')) {
      return "I'm processing too many requests right now. Please try again in a moment.";
    }

    // If API call fails, provide a reasonable fallback response
    return generateFallbackResponse(messages[messages.length - 1].content);
  }
}

/**
 * Generate a summary of the provided text
 */
export async function summarizeText(text: string, options?: {
  maxLength?: number;
  temperature?: number;
}): Promise<string> {
  try {
    if (!GEMINI_TOKEN) {
      throw new Error('Gemini API token not configured');
    }

    // Check rate limit
    await rateLimiter.checkRateLimit();

    // Log the API call
    console.log(`Gemini API call: summarizeText with model ${SUMMARIZE_MODEL}`);

    // Truncate text if it's too long (token limit considerations)
    const truncatedText = text.length > 30000 ? text.substring(0, 30000) + "..." : text;

    const prompt = `
    
    Could you please provide a concise and comprehensive summary of the given text? 
    The summary should capture the main points and key details of the text while conveying the author's intended meaning accurately. 
    Please ensure that the summary is well-organized and easy to read, with clear headings and subheadings to guide the reader through each section. 
    The length of the summary should be appropriate to capture the main points and key details of the 
    text, without including unnecessary information or becoming overly long.
    This summary will be used by a high school or college level student to understand the key points of the text.
    
    IMPORTANT: The summary MUST be at a maximum of 60% of the original word count.

    Given text:
    ${truncatedText}
    
    `;

    const model = genAI.getGenerativeModel({
      model: SUMMARIZE_MODEL,
      safetySettings,
      generationConfig: {
        temperature: options?.temperature || 0.3,
        maxOutputTokens: 1000, // Increased to handle larger summaries
      }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    return response.text().trim();
  } catch (error) {
    console.error('Error summarizing text with Gemini:', error);

    if (error instanceof Error && error.message.includes('Rate limit')) {
      return "I'm processing too many requests right now. Please try again in a moment.";
    }

    // Fallback summary generation
    return generateSimpleSummary(text);
  }
}

export async function generateQuizQuestions(
  topic: string,
  numberOfQuestions: number = 5,
  content?: string,
  options?: {
    temperature?: number;
    maxOutputTokens?: number;
    customInstructions?: string;
  }
): Promise<string> {
  const prompt = `
${options?.customInstructions ? `CUSTOM INSTRUCTIONS: ${options.customInstructions}\n\n` : ''}
Generate ${numberOfQuestions} multiple-choice quiz questions about the topic: ${topic}. 
${content ? `The questions should be based on the following content:\n\n${content}\n\n` : ''}

IMPORTANT - FOLLOW THESE FORMATTING RULES EXACTLY:
1. Number each question like "Question 1:" (with the colon)
2. Each question should be on a single line immediately after the question number
3. Provide exactly 4 options labeled A), B), C), and D) - include the parenthesis
4. Put ONLY ONE correct answer and mark it with "(correct)" at the end
5. Each option should be on its own line
6. Do not add any extra explanations, notes, or text between questions
7. The incorrect options must be plausible but definitely wrong

Format your response EXACTLY like this example:

Question 1: What is the capital of France?
A) London
B) Berlin
C) Paris (correct)
D) Madrid

Question 2: Which element has the chemical symbol "O"?
A) Gold
B) Oxygen (correct)
C) Osmium
D) Polonium

And so on for all ${numberOfQuestions} questions.

Remember, your answer MUST maintain this EXACT format for proper processing.
`;

  console.log(`Gemini API call: generateQuizQuestions with topic "${topic}"`);
  return generateText(prompt, {
    temperature: options?.temperature || 0.5, // Lower temperature for more consistent formatting
    maxOutputTokens: options?.maxOutputTokens || 2000
  });
}

/**
 * Generate quiz in JSON format
 */
export async function generateQuizJSON(
  topic: string,
  numberOfQuestions: number = 5,
  difficulty: string = "Medium"
): Promise<any> {
  const prompt = `
    Generate a quiz about "${topic}" with ${numberOfQuestions} questions.
    Difficulty level: ${difficulty}.

    Return a JSON object with the following structure:
    {
      "title": "A creative title for the quiz",
      "description": "A brief description of the quiz",
      "questions": [
        {
          "text": "Question text",
          "question_type": "multiple_choice",
          "options": [
            { "text": "Option 1", "isCorrect": false },
            { "text": "Option 2", "isCorrect": true },
            { "text": "Option 3", "isCorrect": false },
            { "text": "Option 4", "isCorrect": false }
          ]
        }
      ]
    }

    Ensure the JSON is valid and strictly follows this structure.
  `;

  console.log(`Gemini API call: generateQuizJSON with topic "${topic}"`);
  const response = await generateText(prompt, {
    temperature: 0.7,
    model: "gemini-2.0-flash"
  });

  try {
    // Clean up markdown code blocks if present
    const cleanResponse = response.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanResponse);
  } catch (e) {
    console.error("Failed to parse Gemini response as JSON", e);
    throw new Error("Failed to generate quiz JSON");
  }
}

/**
 * Generate flashcards based on provided content
 */
export async function generateFlashcards(
  content: string,
  numberOfCards: number = 10,
  options?: {
    temperature?: number;
    customInstructions?: string;
  }
): Promise<string> {
  const prompt = `
You are an expert at creating educational flashcards from academic content.

${options?.customInstructions || ''}
IMPORTANT: You MUST create EXACTLY ${numberOfCards} separate flashcards from the provided text.
IMPORTANT: Each flashcard should be 1-2 sentences long.
IMPORTANT: If the text is too short to create ${numberOfCards} flashcards, do not create any extra cards. Just return the number of cards that can be created from the text.

FORMAT INSTRUCTIONS:
- Each flashcard must start with "FRONT:", followed by "BACK:", and "HINT:"
- Each complete flashcard must be separated by "---" (three hyphens)
- Do not number the cards or add any extra formatting
- Do not include any explanatory text outside the flashcard format

CONTENT INSTRUCTIONS:
- The front of each card should be a clear question or concept
- The back should contain a comprehensive answer or explanation
- Create cards that cover the most important concepts from the provided text

EXAMPLE OUTPUT:
FRONT: What is photosynthesis?
BACK: The process by which green plants and some other organisms use sunlight to synthesize foods with carbon dioxide and water, generating oxygen as a byproduct.
HINT: Plants use this process to make their own food using sunlight.
---
FRONT: [Another question]
BACK: [Another answer]
HINT: [Another hint]
---
(and so on...)

Here is the text to generate ${numberOfCards} flashcards from:
---
${content}
---

Generate ${numberOfCards} flashcards following the exact format above:
`;

  console.log(`Gemini API call: generateFlashcards for ${numberOfCards} cards`);
  return generateText(prompt, {
    temperature: options?.temperature || 0.5,
    maxOutputTokens: 2500
  });
}

/**
 * Generate smart suggestions and highlights for a note
 */
export async function generateSmartSuggestions(
  noteContent: string,
  options?: {
    temperature?: number;
    maxOutputTokens?: number;
  }
): Promise<{ suggestions: string[], highlights: string[], summary: string }> {
  try {
    if (!GEMINI_TOKEN) {
      throw new Error('Gemini API token not configured');
    }

    // Check rate limit
    await rateLimiter.checkRateLimit();

    // Truncate text if it's too long (token limit considerations)
    const truncatedNote = noteContent.length > 10000 ? noteContent.substring(0, 10000) + "..." : noteContent;

    const prompt = `
    You are an intelligent study assistant that helps students enhance their notes. 
    
    Given the student's note content below, provide:
    
    1. SUGGESTIONS: Provide 3-5 specific, actionable suggestions to enhance or expand the notes.
       These should be ideas for additional content, clarifications, or improvements. 
       Format as a numbered list.
    
    2. HIGHLIGHTS: Identify 3-5 key concepts or terms that should be highlighted as important.
       These should be the most critical ideas or terms for the student to remember.
       Format as a bulleted list.

    3. SUMMARY: A very brief 2-3 sentence summary of the main points.
    
    Your response must follow this specific JSON format:
    {
      "suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"],
      "highlights": ["key concept 1", "key concept 2", "key concept 3"],
      "summary": "Brief summary of the note content."
    }
    
    Student's note content:
    ${truncatedNote}
    `;

    // Log the API call
    console.log(`Gemini API call: generateSmartSuggestions with model ${TEXT_MODEL}`);

    const model = genAI.getGenerativeModel({
      model: TEXT_MODEL,
      safetySettings,
      generationConfig: {
        temperature: options?.temperature || 0.3,
        maxOutputTokens: options?.maxOutputTokens || 1000,
      }
    });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    try {
      // Extract the JSON part from the response
      const jsonMatch = text.match(/{[\s\S]*}/);
      if (!jsonMatch) {
        throw new Error('Could not parse JSON from response');
      }

      const parsed = JSON.parse(jsonMatch[0]);

      return {
        suggestions: parsed.suggestions || [],
        highlights: parsed.highlights || [],
        summary: parsed.summary || ''
      };
    } catch (parseError) {
      console.error('Error parsing smart suggestions response:', parseError);

      // Provide a fallback structured response
      return {
        suggestions: ['Add more specific examples', 'Connect this topic with related concepts', 'Consider adding diagrams or visual aids'],
        highlights: ['Main concept', 'Key definition', 'Important relationship'],
        summary: 'Note content processed but structured suggestions could not be generated. Consider expanding your notes with more details and specific examples.'
      };
    }
  } catch (error) {
    console.error('Error generating smart suggestions with Gemini:', error);

    // Return a fallback response
    return {
      suggestions: ['Add more detail to your notes', 'Consider organizing with headings', 'Add examples to illustrate concepts'],
      highlights: ['Key point', 'Important concept', 'Critical definition'],
      summary: 'AI assistance is currently unavailable. Try enhancing your notes with more details and structure.'
    };
  }
}

// Helper function to generate simple responses when the API is unavailable
function generateFallbackResponse(message: string): string {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('major') || lowerMessage.includes('career')) {
    return "When choosing a major or career, it's important to consider your interests, strengths, and long-term goals. Consider taking career assessment tests and speaking with professionals in fields you're interested in.";
  }

  if (lowerMessage.includes('college') || lowerMessage.includes('university') || lowerMessage.includes('application')) {
    return "College applications should highlight your strengths, extracurricular activities, and personal growth. Make sure to research each school's specific requirements and deadlines.";
  }

  if (lowerMessage.includes('study') || lowerMessage.includes('exam') || lowerMessage.includes('test')) {
    return "Effective studying involves creating a structured schedule, using active recall techniques, and taking regular breaks. Focus on understanding concepts rather than just memorizing information.";
  }

  if (lowerMessage.includes('time') || lowerMessage.includes('manage') || lowerMessage.includes('schedule')) {
    return "Time management is crucial for academic success. Try techniques like the Pomodoro method (25 minutes of focus followed by a 5-minute break) and prioritize tasks based on deadlines and importance.";
  }

  // Default response
  return "I'm having trouble processing your request at the moment. Could you try again with more details?";
}

// Generates a simple extractive summary when API is unavailable
function generateSimpleSummary(text: string): string {
  // Extract the first few sentences as a simple summary
  const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const importantSentences = sentences.slice(0, Math.min(3, sentences.length));

  let simpleSummary = importantSentences.join(". ");
  if (simpleSummary.length > 0 && !simpleSummary.endsWith(".")) {
    simpleSummary += ".";
  }

  return (
    simpleSummary +
    " (Note: This is an automated excerpt due to summarization service unavailability.)"
  );
}