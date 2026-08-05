import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { User } from "@supabase/supabase-js";

type CardResponse = { 
  id: string;
  card_front: string;
  card_back: string;
  hint?: string;
};
type ErrorResponse = { error: string };

interface CardRequestBody {
  deckId: string;
  cardFront: string;
  cardBack: string;
  hint?: string;
}

// Helper function to wrap authentication
async function withAuth<T>(handler: (req: NextRequest, user: User) => Promise<NextResponse<T>>) {
  return async (req: NextRequest) => {
    try {
      const cookieStore = await cookies();
      const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
      const { data: { user }, error } = await supabase.auth.getUser();
      
      if (error || !user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      
      return await handler(req, user);
    } catch (error) {
      console.error("Authentication error:", error);
      return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
  };
}

// POST endpoint to create a new flashcard
export const POST = withAuth<CardResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json() as CardRequestBody;
    const { deckId, cardFront, cardBack, hint } = body;
    
    if (!deckId || !cardFront || !cardBack) {
      return NextResponse.json({ error: "Deck ID, card front, and card back are required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Check if the user owns the deck
    const { data: deck, error: deckError } = await supabase
      .from("flashcard_decks")
      .select("id")
      .eq("id", deckId)
      .eq("user_id", user.id)
      .single();
      
    if (deckError || !deck) {
      return NextResponse.json({ error: "Deck not found or access denied" }, { status: 404 });
    }
    
    // Create the flashcard in flashcards table
    const { data: card, error: cardError } = await supabase
      .from("flashcards")
      .insert({
        deck_id: deckId,
        user_id: user.id,
        card_front: cardFront.trim(),
        card_back: cardBack.trim(),
        hint: hint?.trim() || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
      
    if (cardError) {
      console.error("Error creating flashcard:", cardError);
      return NextResponse.json({ error: "Failed to create flashcard" }, { status: 500 });
    }
    
    return NextResponse.json(card);
  } catch (error) {
    console.error("Error creating flashcard:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}); 