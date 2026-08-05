import { NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { InferenceClient } from "@huggingface/inference";

const HF_API_TOKEN = process.env.HF_API_TOKEN;

interface FlashcardData {
    card_front: string;
    card_back: string;
    hint?: string;
}

function parseAIGeneratedFlashcards(text: string): FlashcardData[] {
    const cards: FlashcardData[] = [];

    let cardBlocks = text.split(/\n---\n|\n\n---\n\n|---\n|---/);

    if (cardBlocks.length <= 1) {
        cardBlocks = text.split(/\n\d+\.\s*(?=FRONT:|\bFRONT\b:)/i);
    }

    if (cardBlocks.length <= 1) {
        cardBlocks = text.split(/(?<=\n|^)(?=FRONT:|\bFRONT\b:)/i);
        if (cardBlocks[0] && !cardBlocks[0].match(/FRONT:|\bFRONT\b:/i)) {
            cardBlocks.shift();
        }
    }

    for (const block of cardBlocks) {
        if (!block.trim()) continue;

        const frontMatch = block.match(/(?:FRONT:|\bFRONT\b:)\s*([\s\S]*?)(?=(?:BACK:|\bBACK\b:|HINT:|\bHINT\b:)|\n*$)/i);
        const backMatch = block.match(/(?:BACK:|\bBACK\b:)\s*([\s\S]*?)(?=(?:HINT:|\bHINT\b:)|\n*$)/i);
        const hintMatch = block.match(/(?:HINT:|\bHINT\b:)\s*([\s\S]*?)(?=\n*$)/i);

        if (frontMatch && frontMatch[1] && backMatch && backMatch[1]) {
            cards.push({
                card_front: frontMatch[1].trim(),
                card_back: backMatch[1].trim(),
                hint: hintMatch && hintMatch[1] ? hintMatch[1].trim() : '',
            });
        } else {
            // Log parsing errors in production-safe way
            console.warn("Could not parse block into flashcard");
        }
    }

    return cards;
}


export async function POST(request: Request) {
    if (!HF_API_TOKEN) {
        console.error('Hugging Face API token is not configured.');
        return NextResponse.json({ error: 'AI service is not configured.' }, { status: 500 });
    }

    // Initialize Supabase client with cookies
    const supabase = createRouteHandlerClient({ cookies });

    try {
        // Try to get the user
        const { data: { user }, error: authError } = await supabase.auth.getUser();

        if (authError || !user) {
            console.error('Authentication error:', authError);
            return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
        }

        const formData = await request.formData();
        const deckname = formData.get('deckname') as string;
        const notesFile = formData.get('notesFile') as File | null;
        const pastedNotes = formData.get('pastedNotes') as string | null;
        const requestedCardCount = formData.get('numberOfCards') as string | null;


        if (!deckname || deckname.trim() === '') {
            return NextResponse.json({ error: 'Deck name is required.' }, { status: 400 });
        }

        // Check if deck with this name already exists for the user
        const { data: existingDeck } = await supabase
            .from('flashcard_decks')
            .select('id')
            .eq('name', deckname.trim())
            .eq('user_id', user.id)
            .single();
            
        if (existingDeck) {
            return NextResponse.json({ error: "A deck with this name already exists" }, { status: 400 });
        }

        let combinedNotes = "";

        if (notesFile) {
            if (notesFile.type === 'text/plain' || notesFile.name.endsWith('.md')) {
                const fileBuffer = await notesFile.arrayBuffer();
                combinedNotes += Buffer.from(fileBuffer).toString('utf-8') + "\n";
            } else {
                console.warn(`Unsupported file type for direct text extraction: ${notesFile.type}.`);
                combinedNotes += `[Content from file ${notesFile.name} of type ${notesFile.type} was not directly extracted]\n`;
            }
        }

        if (pastedNotes && pastedNotes.trim() !== '') {
            combinedNotes += pastedNotes.trim();
        }

        if (combinedNotes.trim() === '') {
            return NextResponse.json({ error: 'No notes provided to generate flashcards from.' }, { status: 400 });
        }

        const wordCount = combinedNotes.split(/\s+/).length;

        const prompt = `
You are an expert at creating educational flashcards from academic content.

IMPORTANT: You MUST create EXACTLY ${requestedCardCount} separate flashcards from the provided text.
IMPORTANT: Max Each flashcard should be 1-2 sentences long.
IMPORTANT: If the text is too short to create ${requestedCardCount} flashcards, do not create any extra cards. Just return the number of cards that can be created from the text.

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

Here is the text to generate ${requestedCardCount} flashcards from:
---
${combinedNotes}
---

Generate ${requestedCardCount} flashcards following the exact format above:
`;

        // Only log basics for auditing without exposing content
        const client = new InferenceClient(HF_API_TOKEN);

        try {
            const response = await client.chatCompletion({
                provider: "together",
                model: "mistralai/Mistral-7B-Instruct-v0.3",
                messages: [
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
                max_tokens: 2500,
                temperature: 0.5,
            });

            const generatedText = response.choices[0].message.content;

            if (!generatedText) {
                console.error('No generated text in Hugging Face API response');
                return NextResponse.json({ error: 'AI service did not return generated text.' }, { status: 500 });
            }

            const parsedFlashcards = parseAIGeneratedFlashcards(generatedText);

            if (parsedFlashcards.length === 0) {
                console.error('Failed to parse any flashcards from text');
                return NextResponse.json({
                    error: 'AI could not generate any valid flashcards from the provided text. Try rephrasing your notes or using different content.',
                    rawResponse: generatedText
                }, { status: 400 });
            }

            if (parsedFlashcards.length < 2) {
                console.warn(`Only parsed ${parsedFlashcards.length} cards, trying again with explicit formatting...`);

                // If we only got one card, try again with even more explicit formatting
                // This is a backup strategy
                const retryResponse = await client.chatCompletion({
                    provider: "together",
                    model: "mistralai/Mistral-7B-Instruct-v0.3",
                    messages: [
                        {
                            role: "user",
                            content: `
Create EXACTLY 5 separate flashcards from this text. Format each card exactly like this with the separator between cards:

FRONT: [question]
BACK: [answer]
HINT: [hint]
---
FRONT: [question]
BACK: [answer]
HINT: [hint]
---

Text for flashcards:
${combinedNotes}
`,
                        },
                    ],
                    max_tokens: 2500,
                    temperature: 0.5,
                });

                const retryText = retryResponse.choices[0].message.content;
                if (!retryText) {
                    console.warn('No text returned from retry attempt');
                } else {
                    const retryCards = parseAIGeneratedFlashcards(retryText);

                    if (retryCards.length > parsedFlashcards.length) {
                        parsedFlashcards.push(...retryCards.slice(parsedFlashcards.length));
                    }
                }
            }

            // Create the new deck
            const { data: newDeck, error: deckError } = await supabase
                .from('flashcard_decks')
                .insert({
                    name: deckname,
                    user_id: user.id,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();

            if (deckError || !newDeck) {
                console.error('Error creating flashcard deck:', deckError);
                return NextResponse.json({ error: 'Failed to create flashcard deck.' }, { status: 500 });
            }

            // Prepare flashcards for batch insert
            const flashcardsToInsert = parsedFlashcards.map(card => ({
                deck_id: newDeck.id,
                user_id: user.id,
                card_front: card.card_front,
                card_back: card.card_back,
                hint: card.hint || null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            }));

            // Insert all flashcards in a batch
            const { error: cardsError } = await supabase
                .from('flashcards')
                .insert(flashcardsToInsert);

            if (cardsError) {
                console.error('Error creating flashcards:', cardsError);
                
                // Clean up the deck if card insertion fails
                await supabase
                    .from('flashcard_decks')
                    .delete()
                    .eq('id', newDeck.id);
                
                return NextResponse.json({ error: 'Failed to create flashcards.' }, { status: 500 });
            }

            return NextResponse.json({ 
                success: true,
                deckId: newDeck.id,
                cardCount: flashcardsToInsert.length
            }, { status: 201 });

        } catch (error) {
            console.error('Error generating flashcards:', error instanceof Error ? error.message : 'Unknown error');
            return NextResponse.json({ error: 'Failed to generate flashcards.' }, { status: 500 });
        }
    } catch (error) {
        console.error('Error processing request:', error instanceof Error ? error.message : 'Unknown error');
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}