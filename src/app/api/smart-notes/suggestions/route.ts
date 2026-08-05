import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { generateSmartSuggestions } from '@/lib/gemini';
import { estimateTokenUsage, hasSufficientTokens, logTokenUsage } from '@/lib/tokens-utils';

export async function POST(request: Request) {
  // Initialize Supabase client with cookies
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

  try {
    // Get the authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('Authentication error:', authError);
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    // Parse the request body
    const body = await request.json();
    const { content } = body;

    if (!content || typeof content !== 'string') {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    // Check word count limit
    const wordCount = content.trim().split(/\s+/).length;
    const WORD_LIMIT = 2000;

    if (wordCount > WORD_LIMIT) {
      return NextResponse.json({
        error: `Text exceeds the ${WORD_LIMIT} word limit. Your text contains ${wordCount} words. Please reduce the length of your text.`
      }, { status: 400 });
    }

    // Estimate token usage
    const estimatedTokens = estimateTokenUsage('smart-notes', content.length);

    // Check if user has sufficient tokens
    const hasTokens = await hasSufficientTokens(user.id, estimatedTokens);
    if (!hasTokens) {
      return NextResponse.json({
        error: 'Insufficient tokens to generate suggestions. Please upgrade your plan or wait for your next token refill.',
        insufficientTokens: true
      }, { status: 403 });
    }

    // Generate suggestions using Gemini
    const suggestions = await generateSmartSuggestions(content);

    // Log token usage
    await logTokenUsage(user.id, 'smart-notes-suggestions', estimatedTokens, 'completed', {
      contentLength: content.length,
      wordCount
    });

    return NextResponse.json({
      suggestions: suggestions.suggestions,
      highlights: suggestions.highlights,
      summary: suggestions.summary
    });
  } catch (error) {
    console.error('Error generating smart suggestions:', error);
    return NextResponse.json({ error: 'Failed to generate suggestions' }, { status: 500 });
  }
} 