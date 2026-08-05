import { NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

// Define types
interface FlashcardInput {
    cardfront?: string;
    front?: string;
    cardback?: string;
    back?: string;
    hint?: string;
}

interface DeckInput {
    deckname?: string;
    title?: string;
    cards?: FlashcardInput[];
}

// Interface for deck data returned from the database
interface FlashcardDeck {
    id: string;
    name: string;
    description?: string;
    created_at: string;
    updated_at: string;
    card_count?: number;
}

export async function POST(req: Request) {
    try {
        // Use direct Supabase client for authentication
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => Promise.resolve(cookieStore) });

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
        }

        // Get request data
        const body = await req.json() as DeckInput;
        // Support both deckname and title fields
        const deckname = body.deckname || body.title;
        const { cards } = body;

        if (!deckname || !deckname.trim()) {
            return NextResponse.json({ error: "Deck name is required" }, { status: 400 });
        }

        // Check if deck with this name already exists for the user
        const { data: existingDeck } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('name', deckname.trim())
            .eq('user_id', user.id)
            .single();

        if (existingDeck) {
            return NextResponse.json({ error: "Deck Name Already Exists" }, { status: 400 });
        }

        // Create the deck with explicit user_id
        const { data: deck, error: deckError } = await supabase
            .from('flashcard_decks')
            .insert({
                name: deckname.trim(),
                user_id: user.id,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .select()
            .single();

        if (deckError) {
            console.error("Error creating deck:", deckError);
            return NextResponse.json({ error: "Failed to create deck" }, { status: 500 });
        }

        // If cards are provided, create them
        if (Array.isArray(cards) && cards.length > 0) {
            const cardsToInsert = cards.map((card: FlashcardInput) => ({
                deck_id: deck.id,
                user_id: user.id,
                card_front: card.cardfront || card.front || '',
                card_back: card.cardback || card.back || '',
                hint: card.hint || null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }));

            const { error: cardsError } = await supabase
                .from('flashcards')
                .insert(cardsToInsert);

            if (cardsError) {
                console.error("Error creating cards:", cardsError);
                // Consider deleting the deck if cards fail to be created
                await supabase.from('flashcard_decks').delete().eq('id', deck.id);
                return NextResponse.json({ error: "Failed Creating Cards" }, { status: 500 });
            }
        }

        return NextResponse.json({
            success: true,
            deckId: deck.id,
            // Include the deck name in the response for confirmation
            deckName: deck.name
        }, { status: 201 });
    } catch (error: unknown) {
        const err = error as Error;

        console.error("API error:", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function GET() {
    try {
        // Use the direct Supabase client to check authentication status
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => Promise.resolve(cookieStore) });

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            // If not authenticated, return empty decks instead of error
            return NextResponse.json([], { status: 200 });
        }

        // Get all decks for the current user with card counts in a single query
        const { data: rawDecks, error: decksError } = await supabase
            .from('flashcard_decks')
            .select('*, flashcards(count)')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (decksError) {
            console.error("Error fetching decks:", decksError);
            return NextResponse.json({ error: "Failed to fetch decks" }, { status: 500 });
        }

        if (!rawDecks || rawDecks.length === 0) {
            return NextResponse.json([]);
        }

        // Transform the data to match the expected interface
        const decks = rawDecks.map(deck => ({
            id: deck.id,
            name: deck.name,
            description: deck.description,
            created_at: deck.created_at,
            updated_at: deck.updated_at,
            title: deck.name, // Add title property for frontend compatibility
            card_count: deck.flashcards ? deck.flashcards[0]?.count || 0 : 0
        }));

        return NextResponse.json(decks);
    } catch (error: unknown) {
        console.error("API error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
