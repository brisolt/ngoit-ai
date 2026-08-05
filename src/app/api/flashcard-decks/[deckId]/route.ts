import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

// Define interfaces for the deck data
interface DeckUpdateInput {
    name?: string;
    description?: string | null;
    updated_at: string;
}

export async function GET(request: Request, { params }: { params: { deckId: string } }) {
    try {
        const cookieStore = await cookies();
        
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
            // Return an empty object instead of an error
            return NextResponse.json({}, { status: 200 });
        }
        
        const { deckId } = await params;
        
        const { data: deck, error } = await supabase
            .from('flashcard_decks')
            .select('*')
            .eq('id', deckId)
            .eq('user_id', user.id)
            .single();
        
        if (error) {
            console.error('Error fetching deck:', error);
            // Return empty object instead of error
            return NextResponse.json({}, { status: 200 });
        }
        
        if (!deck) {
            // Return empty object if not found
            return NextResponse.json({}, { status: 200 });
        }
        
        // Add 'title' alias for frontend compatibility
        const response = {
            ...deck,
            title: deck.name
        };
        
        return NextResponse.json(response, { status: 200 });
    } catch (error) {
        console.error('Server error:', error);
        // Return empty object in case of error
        return NextResponse.json({}, { status: 200 });
    }
}

export async function PUT(request: Request, { params }: { params: { deckId: string } }) {
    try {
        const cookieStore = await cookies();
        
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        
        const { deckId } = await params;
        let body;
        try {
            body = await request.json();
        } catch (error) {
            console.error('Error parsing JSON:', error);
            return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }
        
        // Support multiple field name variants for the deck name
        const { nickname, name, title, description } = body;
        // Use any available name field with priority: name > title > nickname
        const deckName = name || title || nickname;
        
        if (deckName !== undefined && (typeof deckName !== 'string' || !deckName.trim())) {
            return NextResponse.json({ error: 'Deck name is required and must be a string' }, { status: 400 });
        }
        
        // Build the update object with proper typing
        const updateData: DeckUpdateInput = { 
            updated_at: new Date().toISOString()
        };
        
        // Only add name if it was provided
        if (deckName !== undefined) {
            updateData.name = deckName.trim();
        }
        
        // Add description if provided
        if (description !== undefined) {
            updateData.description = description;
        }
        
        // Only proceed with the update if we have fields to update
        if (Object.keys(updateData).length <= 1) { // Only has updated_at
            return NextResponse.json({ error: 'No fields to update' }, { status: 400 });
        }
        
        const { data: updatedDeck, error } = await supabase
            .from('flashcard_decks')
            .update(updateData)
            .eq('id', deckId)
            .eq('user_id', user.id)
            .select()
            .single();
        
        if (error) {
            console.error('Error updating deck:', error);
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Deck not found or access denied for update' }, { status: 404 });
            }
            return NextResponse.json({ error: 'Failed to update deck' }, { status: 500 });
        }
        
        // Add 'title' alias for frontend compatibility
        const response = {
            ...updatedDeck,
            title: updatedDeck.name
        };
        
        return NextResponse.json(response, { status: 200 });
    } catch (error) {
        console.error('Server error:', error);
        return NextResponse.json({ error: 'Server error', details: typeof error === 'object' && error !== null ? (error as Error).message : 'Unknown error' }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: { deckId: string } }) {
    try {
        const cookieStore = await cookies();
        
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        
        const { deckId } = await params;
        
        // First delete all associated flashcards
        const { error: cardsError } = await supabase
            .from('flashcards')
            .delete()
            .eq("deck_id", deckId);
        
        if (cardsError) {
            console.error('Error deleting cards:', cardsError);
            return NextResponse.json({ error: 'Failed to delete cards in deck' }, { status: 500 });
        }
        
        // Then delete the deck itself
        const { error, count } = await supabase
            .from('flashcard_decks')
            .delete({ count: 'exact' }) 
            .eq('id', deckId)
            .eq('user_id', user.id); 
        
        if (error) {
            console.error('Error deleting deck:', error);
            return NextResponse.json({ error: 'Failed to delete deck' }, { status: 500 });
        }
        
        if (count === 0) {
            return NextResponse.json({ error: 'Deck not found or access denied for deletion' }, { status: 404 });
        }
        
        return NextResponse.json({ message: 'Deck deleted successfully' }, { status: 200 });
    } catch (error) {
        console.error('Server error:', error);
        return NextResponse.json({ error: 'Server error', details: typeof error === 'object' && error !== null ? (error as Error).message : 'Unknown error' }, { status: 500 });
    }
}