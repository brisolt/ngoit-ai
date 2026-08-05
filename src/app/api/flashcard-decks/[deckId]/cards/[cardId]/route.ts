import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function PUT(request: Request, { params }: { params: { deckId: string; cardId: string } }) {
    try {
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore })

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { deckId, cardId } = await params;
        let body;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }

        // The input field names could be either front/back or card_front/card_back
        const { card_front, card_back, front, back, hint } = body;

        // Use whichever field names were provided
        const actualFront = card_front || front;
        const actualBack = card_back || back;

        // Check body parameters
        if ((actualFront !== undefined && (typeof actualFront !== 'string' || !actualFront.trim())) ||
            (actualBack !== undefined && (typeof actualBack !== 'string' || !actualBack.trim()))) {
            return NextResponse.json({ error: 'Card front and back must be non-empty strings if provided' }, { status: 400 });
        }
        if (hint !== undefined && typeof hint !== 'string') {
            return NextResponse.json({ error: 'Hint must be a string if provided' }, { status: 400 });
        }

        // Map input field names to database field names
        const updateData: { card_front?: string; card_back?: string; hint?: string | null; updated_at: string } = {
            updated_at: new Date().toISOString()
        };
        
        if (actualFront !== undefined) updateData.card_front = actualFront.trim();
        if (actualBack !== undefined) updateData.card_back = actualBack.trim();
        if (hint !== undefined) updateData.hint = hint.trim() || null;

        if (Object.keys(updateData).length === 1) { // Only has updated_at
            return NextResponse.json({ error: 'No update data provided' }, { status: 400 });
        }

        // First verify user owns the deck
        const { data: deck } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('id', deckId)
            .eq('user_id', user.id)
            .single();
            
        if (!deck) {
            return NextResponse.json({ error: 'Deck not found or access denied' }, { status: 404 });
        }
    
        const { data: updatedCard, error } = await supabase
            .from('flashcards')
            .update(updateData)
            .eq('id', cardId)
            .eq('deck_id', deckId)
            .select()
            .single();

        if (error) {
            console.error('Error updating flashcard:', error);
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Flashcard not found or access denied' }, { status: 404 });
            }
            return NextResponse.json({ error: 'Failed to update flashcard' }, { status: 500 });
        }
        
        return NextResponse.json(updatedCard, { status: 200 });
    } catch (e: unknown) {
        const error = e instanceof Error ? e.message : 'Unknown error';
        return NextResponse.json({ error: 'Server error', details: error }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: { deckId: string; cardId: string } }) {
    try {
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore })

        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const { deckId, cardId } = await params;

        // First verify user owns the deck
        const { data: deck } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('id', deckId)
            .eq('user_id', user.id)
            .single();
            
        if (!deck) {
            return NextResponse.json({ error: 'Deck not found or access denied' }, { status: 404 });
        }

        const { error, count } = await supabase
            .from('flashcards')
            .delete({ count: 'exact' })
            .eq('id', cardId)
            .eq('deck_id', deckId);

        if (error) {
            console.error('Error deleting flashcard:', error);
            return NextResponse.json({ error: 'Failed to delete flashcard' }, { status: 500 });
        }
        
        if (count === 0) {
            return NextResponse.json({ error: 'Flashcard not found or access denied' }, { status: 404 });
        }
        
        return NextResponse.json({ message: 'Flashcard deleted successfully' }, { status: 200 });
    } catch (e: unknown) {
        const error = e instanceof Error ? e.message : 'Unknown error';
        return NextResponse.json({ error: 'Server error', details: error }, { status: 500 });
    }
}