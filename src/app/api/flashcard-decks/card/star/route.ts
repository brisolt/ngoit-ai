import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

/**
 * POST /api/flashcard-decks/card/star
 * 
 * Stars or unstars a flashcard for the current user
 * Body: { flashcardId: string, deckId: string, starred: boolean }
 */
export async function POST(request: Request) {
  try {
    const supabase = createRouteHandlerClient({ cookies: () => cookies() });
    
    // Check auth
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const userId = session.user.id;
    const body = await request.json();
    const { flashcardId, deckId, starred } = body;
    
    if (!flashcardId || !deckId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    let success = false;
    
    if (starred) {
      // Star the card - implement inline instead of using DAL
      try {
        const { error } = await supabase
          .from("starred_flashcards")
          .upsert({
            user_id: userId,
            flashcard_id: flashcardId,
            deck_id: deckId,
            updated_at: new Date().toISOString()
          });
        
        if (error) {
          console.error("Error starring flashcard:", error);
          success = false;
        } else {
          success = true;
        }
      } catch (error) {
        console.error("Error in starring flashcard:", error);
        success = false;
      }
      
      if (!success) {
        return NextResponse.json({ error: 'Failed to star flashcard' }, { status: 500 });
      }
    } else {
      // Unstar the card - implement inline instead of using DAL
      try {
        const { error } = await supabase
          .from("starred_flashcards")
          .delete()
          .eq("user_id", userId)
          .eq("flashcard_id", flashcardId);
        
        if (error) {
          console.error("Error unstarring flashcard:", error);
          success = false;
        } else {
          success = true;
        }
      } catch (error) {
        console.error("Error in unstarring flashcard:", error);
        success = false;
      }
      
      if (!success) {
        return NextResponse.json({ error: 'Failed to unstar flashcard' }, { status: 500 });
      }
    }
    
    return NextResponse.json({ success: true, starred });
  } catch (error) {
    console.error('Error in star flashcard route:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 