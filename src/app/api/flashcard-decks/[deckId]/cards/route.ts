import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';

export async function GET(request: Request, { params }: { params: { deckId: string } }) {
    try {
        const cookieStore = await cookies();
        
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
            // Return empty array instead of error for unauthenticated users
            return NextResponse.json([], { status: 200 });
        }
        
        const { deckId } = await params;
        
        // Check if user owns the deck using flashcard_decks table
        const { data: deckOwner, error: deckOwnerError } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('id', deckId)
            .eq('user_id', user.id)
            .single();
        
        if (deckOwnerError || !deckOwner) {
            // Return empty array if deck not found or access denied
            return NextResponse.json([], { status: 200 });
        }
        
        // Use flashcards table
        const { data: flashcards, error } = await supabase
            .from('flashcards')
            .select('*')
            .eq('deck_id', deckId)
            .order('created_at', { ascending: true });
        
        if (error) {
            console.error('Error fetching flashcards:', error);
            return NextResponse.json([], { status: 200 });
        }
        
        return NextResponse.json(flashcards || [], { status: 200 });
    } catch (error) {
        console.error('Server error:', error);
        return NextResponse.json([], { status: 200 });
    }
}

interface FlashcardInput {
    cardfront?: string;
    cardback?: string;
    front?: string;
    back?: string;
    hint?: string;
}

export async function POST(request: Request, { params }: { params: { deckId: string } }) {
    try {
        const cookieStore = await cookies();
        
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        
        const { deckId } = await params;
        let body: FlashcardInput;
        try {
            body = await request.json();
        } catch (error) {
            // Properly handle error but don't use the value
            console.error('Error parsing JSON:', error);
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }
        
        const { cardfront, cardback, front, back, hint } = body;
        
        // Support both naming conventions
        const actualFront = cardfront || front;
        const actualBack = cardback || back;
        
        if (typeof actualFront !== 'string' || !actualFront.trim() ||
            typeof actualBack !== 'string' || !actualBack.trim()) {
            return NextResponse.json({ error: 'Card front and back are required' }, { status: 400 });
        }
        
        if (hint && typeof hint !== 'string') {
            return NextResponse.json({ error: 'Hint must be a string if provided' }, { status: 400 });
        }
        
        // Check if user owns the deck using flashcard_decks table
        const { data: deckOwner, error: deckOwnerError } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('id', deckId)
            .eq('user_id', user.id)
            .single();
        
        if (deckOwnerError || !deckOwner) {
            return NextResponse.json({ error: 'Deck not found or access denied for adding card' }, { status: 404 });
        }
        
        // Insert into flashcards table with proper field names and user_id
        const { data: newCard, error } = await supabase
            .from('flashcards')
            .insert({
                deck_id: deckId,
                user_id: user.id,  // Include user_id for RLS policies
                card_front: actualFront.trim(),
                card_back: actualBack.trim(),
                hint: hint?.trim() || null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            })
            .select()
            .single();
            
        if (error) {
            console.error('Error creating flashcard:', error);
            return NextResponse.json({ error: 'Failed to create flashcard' }, { status: 500 });
        }
        
        return NextResponse.json(newCard, { status: 201 });
    } catch (error) {
        console.error('Server error:', error);
        return NextResponse.json({ error: 'Server error', details: typeof error === 'object' && error !== null ? (error as Error).message : 'Unknown error' }, { status: 500 });
    }
}