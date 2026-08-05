import { getSupabaseClient, getAuthenticatedUser } from "./index";

interface FlashcardPayload {
  cardfront: string;
  cardback: string;
  hint?: string;
}

interface DeckPayload {
  deckname: string;
  cards: FlashcardPayload[];
}

// Interfaces for Flashcard data
export interface Deck {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  category?: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  card_count?: number; // Virtual field from count
}

export interface Card {
  id: string;
  deck_id: string;
  card_front: string;
  card_back: string;
  hint?: string;
  position: number;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface FlashcardProgress {
  id: string;
  user_id: string;
  card_id: string;
  ease_factor: number;
  interval: number;
  repetition: number;
  due_date: string;
  created_at: string;
  updated_at: string;
}

export interface FlashcardReview {
  id: string;
  user_id: string;
  card_id: string;
  is_correct: boolean;
  response_time_ms?: number;
  reviewed_at: string;
  created_at: string;
}

export interface CardWithProgress extends Card {
  progress?: FlashcardProgress;
  reviews?: FlashcardReview[];
}

// Additional interface for starred flashcards
export interface StarredFlashcard {
  id: string;
  user_id: string;
  flashcard_id: string;
  deck_id: string;
  created_at: string;
  updated_at: string;
}

// Check if deck exists by name for a user
export async function deckExistsByName(deckname: string) {
  const supabase = await getSupabaseClient();
  const user = await getAuthenticatedUser();
  
  const { data, error } = await supabase
    .from("deck")
    .select()
    .eq("nickname", deckname)
    .eq("user_id", user.id);
  
  return { exists: data && data.length > 0, data, error };
}

// Create a new deck (legacy version)
export async function createLegacyDeck(deckname: string, userId: string) {
  const supabase = await getSupabaseClient();
  
  const { error } = await supabase.from("deck").insert({
    nickname: deckname,
    user_id: userId
  });
  
  if (error) {
    throw new Error("Error Creating Deck");
  }
  
  // Get the newly created deck
  const { data } = await supabase
    .from("deck")
    .select()
    .eq("nickname", deckname)
    .eq("user_id", userId);
    
  return data?.[0];
}

// Create a flashcard
export async function createFlashcard(
  cardFront: string, 
  cardBack: string, 
  deckId: string, 
  hint?: string
) {
  const supabase = await getSupabaseClient();
  
  const { error } = await supabase.from("flashcards").insert({
    card_front: cardFront,
    card_back: cardBack,
    deck_id: deckId,
    hint
  });
  
  if (error) {
    throw new Error("Failed Creating Card");
  }
}

// Get all decks for a user
export async function getAllDecksForUser() {
  const supabase = await getSupabaseClient();
  const user = await getAuthenticatedUser();
  
  const { data, error } = await supabase
    .from('deck')
    .select("")
    .eq('user_id', user.id)
    .order('created_on', { ascending: false });
  
  if (error) {
    throw new Error("Error fetching decks");
  }
  
  return data;
}

// Create a complete deck with flashcards
export async function createCompleteDeck(deckData: DeckPayload, userId?: string) {
  const user = userId || (await getAuthenticatedUser());
  const supabase = await getSupabaseClient();
  const actualUserId = typeof user === 'string' ? user : user.id;
  
  try {
    // Check if deck already exists - use flashcard_decks table
    const { data, error } = await supabase
      .from("flashcard_decks")
      .select()
      .eq("name", deckData.deckname) // Use name instead of title
      .eq("user_id", actualUserId);
    
    if (error) {
      console.error("Error checking if deck exists:", error);
      throw new Error("Error checking if deck exists");
    }
    
    const exists = data && data.length > 0;
    if (exists) {
      throw new Error("Deck Name Already Exists");
    }
    
    // Create the deck in flashcard_decks table
    const currentTime = new Date().toISOString();
    const { error: insertError, data: insertData } = await supabase
      .from("flashcard_decks")
      .insert({
        name: deckData.deckname, // Use name instead of title
        user_id: actualUserId,
        description: '',
        created_at: currentTime,
        updated_at: currentTime
      })
      .select();
      
    if (insertError) {
      console.error("Error creating deck:", insertError);
      throw new Error("Error Creating Deck");
    }
    
    const deck = insertData?.[0];
    if (!deck) {
      throw new Error("Error Creating Deck - No deck returned");
    }
    
    // Create flashcards in flashcards table with proper field names
    for (let i = 0; i < deckData.cards.length; i++) {
      const card = deckData.cards[i];
      const { error: cardError } = await supabase
        .from("flashcards")
        .insert({
          deck_id: deck.id,
          card_front: card.cardfront, // Use card_front for flashcards table
          card_back: card.cardback, // Use card_back for flashcards table
          hint: card.hint || null,
          user_id: actualUserId,
          created_at: currentTime,
          updated_at: currentTime
        });
        
      if (cardError) {
        console.error("Error creating card:", cardError);
        throw new Error("Failed Creating Card");
      }
    }
    
    return deck;
  } catch (error) {
    console.error("Error in createCompleteDeck:", error);
    throw error;
  }
}

// Deck functions
export async function getDecks(): Promise<Deck[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("flashcard_decks")
    .select("*, card_count:flashcards(count)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching decks:", error);
    throw new Error("Failed to fetch flashcard decks");
  }

  // Process the counted cards
  return data.map(deck => ({
    ...deck,
    card_count: deck.card_count?.[0]?.count || 0
  }));
}

export async function getDeckById(deckId: string): Promise<Deck | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("flashcard_decks")
    .select("*, card_count:flashcards(count)")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Deck not found
      return null;
    }
    console.error("Error fetching deck:", error);
    throw new Error("Failed to fetch deck");
  }

  return {
    ...data,
    card_count: data.card_count?.[0]?.count || 0
  };
}

export async function createFlashcardDeck(title: string, description?: string, category?: string): Promise<Deck> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("flashcard_decks")
    .insert({
      user_id: user.id,
      title,
      description,
      category,
      is_public: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating deck:", error);
    throw new Error("Failed to create deck");
  }

  return {
    ...data,
    card_count: 0
  };
}

export async function updateDeck(deckId: string, updates: Partial<Deck>): Promise<Deck> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existingDeck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .single();

  if (!existingDeck) {
    throw new Error("Deck not found or access denied");
  }

  // Remove fields that shouldn't be updated directly
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, user_id, card_count, created_at, ...updateData } = updates as Partial<Deck>;

  const { data, error } = await supabase
    .from("flashcard_decks")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", deckId)
    .select("*, card_count:flashcards(count)")
    .single();

  if (error) {
    console.error("Error updating deck:", error);
    throw new Error("Failed to update deck");
  }

  return {
    ...data,
    card_count: data.card_count?.[0]?.count || 0
  };
}

export async function deleteDeck(deckId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: existingDeck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .single();

  if (!existingDeck) {
    throw new Error("Deck not found or access denied");
  }

  // Delete all cards in the deck first
  await supabase
    .from("flashcards")
    .delete()
    .eq("deck_id", deckId);

  // Then delete the deck
  const { error } = await supabase
    .from("flashcard_decks")
    .delete()
    .eq("id", deckId);

  if (error) {
    console.error("Error deleting deck:", error);
    throw new Error("Failed to delete deck");
  }

  return true;
}

// Card functions
export async function getCardsByDeckId(deckId: string): Promise<CardWithProgress[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // First verify deck ownership
  const { data: deck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .single();

  if (!deck) {
    throw new Error("Deck not found or access denied");
  }

  // Get cards with progress and reviews
  const { data, error } = await supabase
    .from("flashcards")
    .select(`
      *,
      progress:flashcard_progress(*)
    `)
    .eq("deck_id", deckId)
    .order("position", { ascending: true });

  if (error) {
    console.error("Error fetching cards:", error);
    throw new Error("Failed to fetch cards");
  }

  // Format the returned data
  return data.map(card => ({
    ...card,
    progress: card.progress?.[0] || undefined
  }));
}

export async function getCardById(cardId: string): Promise<CardWithProgress | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Get the card with progress and recent reviews
  const { data, error } = await supabase
    .from("flashcards")
    .select(`
      *,
      deck:flashcard_decks!inner(*),
      progress:flashcard_progress(*),
      reviews:flashcard_reviews(*)
    `)
    .eq("id", cardId)
    .eq("deck.user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Card not found
      return null;
    }
    console.error("Error fetching card:", error);
    throw new Error("Failed to fetch card");
  }

  // Format the returned data
  return {
    ...data,
    deck_id: data.deck_id,
    progress: data.progress?.[0] || undefined,
    reviews: data.reviews || []
  };
}

export async function createCard(
  deckId: string,
  front: string,
  back: string,
  hint?: string
): Promise<Card> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify deck ownership
  const { data: deck } = await supabase
    .from("flashcard_decks")
    .select("id")
    .eq("id", deckId)
    .eq("user_id", user.id)
    .single();

  if (!deck) {
    throw new Error("Deck not found or access denied");
  }

  // Get the highest position to add the new card at the end
  const { data: lastCard } = await supabase
    .from("flashcards")
    .select("position")
    .eq("deck_id", deckId)
    .order("position", { ascending: false })
    .limit(1)
    .single();

  const nextPosition = lastCard ? lastCard.position + 1 : 0;

  // Create the card
  const { data, error } = await supabase
    .from("flashcards")
    .insert({
      deck_id: deckId,
      card_front: front,
      card_back: back,
      hint,
      position: nextPosition,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating card:", error);
    throw new Error("Failed to create card");
  }

  return data;
}

export async function updateCard(
  cardId: string,
  updates: Partial<Card>
): Promise<Card> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: card } = await supabase
    .from("flashcards")
    .select("id, deck:flashcard_decks!inner(user_id)")
    .eq("id", cardId)
    .eq("deck.user_id", user.id)
    .single();

  if (!card) {
    throw new Error("Card not found or access denied");
  }

  // Remove fields that shouldn't be updated directly
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, deck_id, created_at, ...updateData } = updates as Partial<Card>;

  // Update the card
  const { data, error } = await supabase
    .from("flashcards")
    .update({
      ...updateData,
      updated_at: new Date().toISOString()
    })
    .eq("id", cardId)
    .select()
    .single();

  if (error) {
    console.error("Error updating card:", error);
    throw new Error("Failed to update card");
  }

  return data;
}

export async function deleteCard(cardId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership
  const { data: card } = await supabase
    .from("flashcards")
    .select("id, deck:flashcard_decks!inner(user_id)")
    .eq("id", cardId)
    .eq("deck.user_id", user.id)
    .single();

  if (!card) {
    throw new Error("Card not found or access denied");
  }

  // Delete the card
  const { error } = await supabase
    .from("flashcards")
    .delete()
    .eq("id", cardId);

  if (error) {
    console.error("Error deleting card:", error);
    throw new Error("Failed to delete card");
  }

  return true;
}

// Progress tracking functions
export async function getCardProgress(cardId: string): Promise<FlashcardProgress | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("flashcard_progress")
    .select("*")
    .eq("card_id", cardId)
    .eq("user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Progress not found
      return null;
    }
    console.error("Error fetching card progress:", error);
    throw new Error("Failed to fetch card progress");
  }

  return data;
}

export async function updateCardProgress(
  cardId: string,
  easeFactor: number,
  interval: number,
  repetition: number
): Promise<FlashcardProgress> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Calculate due date based on interval
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + interval);

  // Check if progress record exists
  const { data: existingProgress } = await supabase
    .from("flashcard_progress")
    .select("id")
    .eq("card_id", cardId)
    .eq("user_id", user.id)
    .single();

  if (existingProgress) {
    // Update existing progress
    const { data, error } = await supabase
      .from("flashcard_progress")
      .update({
        ease_factor: easeFactor,
        interval: interval,
        repetition: repetition,
        due_date: dueDate.toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq("id", existingProgress.id)
      .select()
      .single();

    if (error) {
      console.error("Error updating card progress:", error);
      throw new Error("Failed to update card progress");
    }

    return data;
  } else {
    // Create new progress record
    const { data, error } = await supabase
      .from("flashcard_progress")
      .insert({
        user_id: user.id,
        card_id: cardId,
        ease_factor: easeFactor,
        interval: interval,
        repetition: repetition,
        due_date: dueDate.toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating card progress:", error);
      throw new Error("Failed to create card progress");
    }

    return data;
  }
}

// Review history functions
export async function getCardReviews(cardId: string): Promise<FlashcardReview[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("flashcard_reviews")
    .select("*")
    .eq("card_id", cardId)
    .eq("user_id", user.id)
    .order("reviewed_at", { ascending: false });

  if (error) {
    console.error("Error fetching card reviews:", error);
    throw new Error("Failed to fetch card reviews");
  }

  return data;
}

export async function recordCardReview(
  cardId: string,
  isCorrect: boolean,
  responseTimeMs?: number
): Promise<FlashcardReview> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Record review
  const { data, error } = await supabase
    .from("flashcard_reviews")
    .insert({
      user_id: user.id,
      card_id: cardId,
      is_correct: isCorrect,
      response_time_ms: responseTimeMs,
      reviewed_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    console.error("Error recording card review:", error);
    throw new Error("Failed to record card review");
  }

  return data;
}

// Get cards due for review
export async function getDueCards(limit: number = 20): Promise<CardWithProgress[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Get cards that are due for review
  const { data, error } = await supabase
    .from("flashcard_progress")
    .select(`
      *,
      card:flashcards!inner(
        *,
        deck:flashcard_decks!inner(*)
      )
    `)
    .eq("user_id", user.id)
    .eq("card.deck.user_id", user.id)
    .lte("due_date", new Date().toISOString())
    .order("due_date", { ascending: true })
    .limit(limit);

  if (error) {
    console.error("Error fetching due cards:", error);
    throw new Error("Failed to fetch due cards");
  }

  // Format the returned data
  return data.map(progress => ({
    ...progress.card,
    progress: {
      id: progress.id,
      user_id: progress.user_id,
      card_id: progress.card_id,
      ease_factor: progress.ease_factor,
      interval: progress.interval,
      repetition: progress.repetition,
      due_date: progress.due_date,
      created_at: progress.created_at,
      updated_at: progress.updated_at
    }
  }));
}

// Star a flashcard
export async function starFlashcard(flashcardId: string, deckId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();
  
  try {
    const { error } = await supabase
      .from("starred_flashcards")
      .upsert({
        user_id: user.id,
        flashcard_id: flashcardId,
        deck_id: deckId,
        updated_at: new Date().toISOString()
      });
    
    if (error) {
      console.error("Error starring flashcard:", error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error("Error in starFlashcard:", error);
    return false;
  }
}

// Unstar a flashcard
export async function unstarFlashcard(flashcardId: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();
  
  try {
    const { error } = await supabase
      .from("starred_flashcards")
      .delete()
      .eq("user_id", user.id)
      .eq("flashcard_id", flashcardId);
    
    if (error) {
      console.error("Error unstarring flashcard:", error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error("Error in unstarFlashcard:", error);
    return false;
  }
}

// Get starred flashcards for a user, optionally filtered by deck
export async function getStarredFlashcards(deckId?: string): Promise<CardWithProgress[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();
  
  try {
    // First, get the starred flashcard IDs
    let query = supabase
      .from("starred_flashcards")
      .select("flashcard_id")
      .eq("user_id", user.id);
    
    if (deckId) {
      query = query.eq("deck_id", deckId);
    }
    
    const { data: starredData, error: starredError } = await query;
    
    if (starredError) {
      console.error("Error fetching starred flashcards:", starredError);
      return [];
    }
    
    if (!starredData?.length) {
      return [];
    }
    
    // Extract the flashcard IDs
    const flashcardIds = starredData.map(item => item.flashcard_id);
    
    // Fetch the full flashcard details
    const { data: cardsData, error: cardsError } = await supabase
      .from("flashcards")
      .select("*")
      .in("id", flashcardIds);
    
    if (cardsError) {
      console.error("Error fetching flashcard details:", cardsError);
      return [];
    }
    
    // Return the card details
    return cardsData;
  } catch (error) {
    console.error("Error in getStarredFlashcards:", error);
    return [];
  }
}

// Check if flashcards are starred
export async function getStarredStatus(flashcardIds: string[]): Promise<Record<string, boolean>> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();
  
  try {
    const { data, error } = await supabase
      .from("starred_flashcards")
      .select("flashcard_id")
      .eq("user_id", user.id)
      .in("flashcard_id", flashcardIds);
    
    if (error) {
      console.error("Error fetching starred status:", error);
      return {};
    }
    
    // Create a mapping of flashcardId to starred status
    const starredMap: Record<string, boolean> = {};
    
    // Initialize all as not starred
    flashcardIds.forEach(id => {
      starredMap[id] = false;
    });
    
    // Update the ones that are starred
    data?.forEach(item => {
      starredMap[item.flashcard_id] = true;
    });
    
    return starredMap;
  } catch (error) {
    console.error("Error in getStarredStatus:", error);
    return {};
  }
} 