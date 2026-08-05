import { NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const isDue = url.searchParams.get('due') === 'true';
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get current user
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    
    // Base query
    let query = supabase
      .from('flashcard_progress')
      .select(`
        id,
        card_id,
        ease_factor,
        interval,
        repetition,
        next_review_at,
        flashcards (
          id,
          card_front,
          card_back,
          hint,
          deck_id
        )
      `)
      .eq('user_id', user.id);
    
    // Add due filter if requested
    if (isDue) {
      const now = new Date().toISOString();
      query = query.lte('next_review_at', now);
    }
    
    // Execute query
    const { data, error } = await query;
    
    if (error) {
      console.error('Error fetching flashcard progress:', error);
      return NextResponse.json({ error: 'Failed to fetch progress' }, { status: 500 });
    }
    
    return NextResponse.json({ progress: data || [] });
  } catch (error) {
    console.error('Error processing request:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 