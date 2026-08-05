import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

/**
 * GET /api/flashcard-decks/starred?deckId=<optional>
 * 
 * Gets all starred flashcards for the current user
 * If deckId is provided, returns only starred cards for that deck
 */
export async function GET(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies: () => cookies() });
    
    // Check auth
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id;
    const url = new URL(request.url);
    const deckId = url.searchParams.get('deckId');
    
    // Implement the starred cards fetching logic directly
    try {
      // First, get the starred flashcard IDs
      let query = supabase
        .from("starred_flashcards")
        .select(`
          flashcard_id,
          flashcards:flashcard_id (
            id,
            card_front,
            card_back,
            hint,
            deck_id
          )
        `)
        .eq("user_id", userId);
      
      // Filter by deck if provided
      if (deckId) {
        query = query.eq("deck_id", deckId);
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error("Error fetching starred flashcards:", error);
        return NextResponse.json({ error: 'Failed to fetch starred flashcards' }, { status: 500 });
      }
      
      // Map to expected format, extracting the nested flashcards data
      const starredCards = data.map(item => item.flashcards);
      
      return NextResponse.json(starredCards);
    } catch (error) {
      console.error("Error in getStarredFlashcards:", error);
      return NextResponse.json({ error: 'Failed to fetch starred flashcards' }, { status: 500 });
    }
  } catch (error) {
    console.error('Error in get starred flashcards route:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 