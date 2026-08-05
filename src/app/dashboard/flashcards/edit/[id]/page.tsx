'use client'

import { Suspense, useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import { ArrowLeft, Save, Plus, Trash2, Loader2, Edit3, FileText, HelpCircle } from "lucide-react";
import Link from 'next/link';
import { apiGet, apiPost, apiPut } from '@/lib/api-utils';
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface Flashcard {
  id?: string;
  card_front?: string;
  card_back?: string;
  front?: string;
  back?: string;
  hint?: string;
}

interface FlashcardDeck {
  id: string;
  title?: string;
  name?: string;
  nickname?: string;
  cards: Flashcard[];
  card_count?: number;
}

const FlashcardEditorEnhanced = () => {
  const params = useParams();
  const router = useRouter();
  const deckId = params?.id as string;
  const isNewDeck = deckId === 'new';

  const [deck, setDeck] = useState<FlashcardDeck>({
    id: isNewDeck ? '' : deckId,
    title: '',
    cards: [{ front: '', back: '', hint: '' }]
  });

  const [isLoading, setIsLoading] = useState(!isNewDeck);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load deck from API if it exists
  useEffect(() => {
    if (isNewDeck) {
      return;
    }

    async function fetchDeck() {
      setIsLoading(true);
      setError(null);

      const deckResponse = await apiGet<{ id: string; name?: string; title?: string; nickname?: string; }>(`/api/flashcard-decks/${deckId}`);

      if (deckResponse.error) {
        setError(`Error loading deck: ${deckResponse.error}`);
        setIsLoading(false);
        return;
      }

      if (!deckResponse.data) {
        setError('Failed to load deck data');
        setIsLoading(false);
        return;
      }

      const cardsResponse = await apiGet<Flashcard[]>(`/api/flashcard-decks/${deckId}/cards`);

      if (cardsResponse.error) {
        setError(`Error loading cards: ${cardsResponse.error}`);
        setIsLoading(false);
        return;
      }

      const formattedCards = (cardsResponse.data || []).map(card => ({
        id: card.id,
        front: card.card_front || card.front || '',
        back: card.card_back || card.back || '',
        hint: card.hint || '',
      }));

      setDeck({
        id: deckResponse.data.id,
        title: deckResponse.data.title || deckResponse.data.name || deckResponse.data.nickname || 'Untitled Deck',
        cards: formattedCards.length > 0 ? formattedCards : [{ front: '', back: '', hint: '' }]
      });

      setIsLoading(false);
    }

    fetchDeck();
  }, [deckId, isNewDeck]);

  const handleSave = async () => {
    if (!deck.title?.trim()) {
      setError('Please enter a title for your deck');
      return;
    }

    if (deck.cards.some(card => !card.front?.trim() || !card.back?.trim())) {
      setError('Please fill out both sides of all flashcards');
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      if (isNewDeck) {
        // Create a new deck
        const deckData = {
          deckname: deck.title.trim(),
          name: deck.title.trim(),
          title: deck.title.trim(),
          cards: deck.cards.map(card => ({
            cardfront: card.front?.trim(),
            cardback: card.back?.trim(),
            hint: card.hint?.trim() || ''
          }))
        };

        const response = await apiPost<{ success: boolean; deckId: string }, typeof deckData>('/api/flashcard-decks', deckData);

        if (response.error) {
          throw new Error(response.error);
        }

        if (!response.data?.deckId) {
          throw new Error('No deck ID returned from the server');
        }
      } else {
        // Update existing deck
        const deckResponse = await apiPut<{ id: string }, { name: string, nickname: string, title: string }>(`/api/flashcard-decks/${deckId}`, {
          name: deck.title.trim(),
          nickname: deck.title.trim(),
          title: deck.title.trim()
        });

        if (deckResponse.error) {
          throw new Error(`Failed to update deck: ${deckResponse.error}`);
        }

        // Update existing cards and add new ones
        for (const card of deck.cards) {
          if (card.id) {
            // Update existing card
            const cardData = {
              card_front: card.front?.trim(),
              card_back: card.back?.trim(),
              hint: card.hint?.trim() || ''
            };

            const cardResponse = await apiPut<Flashcard, typeof cardData>(
              `/api/flashcard-decks/${deckId}/cards/${card.id}`,
              cardData
            );

            if (cardResponse.error) {
              throw new Error(`Failed to update card: ${cardResponse.error}`);
            }
          } else {
            // Add new card
            const cardData = {
              cardfront: card.front?.trim(),
              cardback: card.back?.trim(),
              hint: card.hint?.trim() || ''
            };

            const cardResponse = await apiPost<Flashcard, typeof cardData>(
              `/api/flashcard-decks/${deckId}/cards`,
              cardData
            );

            if (cardResponse.error) {
              throw new Error(`Failed to create card: ${cardResponse.error}`);
            }
          }
        }
      }

      // Redirect to the flashcards page
      router.push('/dashboard/flashcards');
    } catch (err) {
      console.error('Error saving deck:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
      setIsSaving(false);
    }
  };

  const handleCardChange = (index: number, field: keyof Flashcard, value: string) => {
    const updatedCards = [...deck.cards];
    updatedCards[index] = { ...updatedCards[index], [field]: value };
    setDeck({ ...deck, cards: updatedCards });
  };

  const addCard = () => {
    setDeck({
      ...deck,
      cards: [...deck.cards, { front: '', back: '', hint: '' }]
    });
  };

  const removeCard = (index: number) => {
    if (deck.cards.length <= 1) {
      setError('You need at least one card in your deck');
      return;
    }

    const updatedCards = deck.cards.filter((_, i) => i !== index);
    setDeck({ ...deck, cards: updatedCards });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-purple-500" />
          <p className="text-gray-400">Loading flashcard deck...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex justify-between items-center mb-6">
          <Link href="/dashboard/flashcards">
            <Button variant="ghost" size="sm" className="flex items-center text-gray-400 hover:text-white hover:bg-white/10 pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Decks
            </Button>
          </Link>

          <GradientButton
            onClick={handleSave}
            disabled={isSaving}
            size="sm"
            className="min-w-[120px]"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Deck
              </>
            )}
          </GradientButton>
        </div>

        {error && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm"
          >
            {error}
          </motion.div>
        )}

        <div className="mb-8">
          <label htmlFor="title" className="block text-sm font-medium text-gray-400 mb-2">
            Deck Title
          </label>
          <Input
            id="title"
            placeholder="e.g., Advanced Biology Terms"
            value={deck.title}
            onChange={(e) => setDeck({ ...deck, title: e.target.value })}
            className="bg-white/5 border-white/10 text-white placeholder:text-gray-600 focus:border-purple-500/50 focus:ring-purple-500/20 h-12 text-lg"
          />
        </div>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
            <Edit3 className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-semibold text-white">Flashcards</h2>
          <span className="ml-auto text-sm text-gray-500">{deck.cards.length} cards</span>
        </div>

        <div className="space-y-6 mb-8">
          <AnimatePresence mode="popLayout">
            {deck.cards.map((card, index) => (
              <motion.div
                key={card.id || `new-${index}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                layout
              >
                <GlassCard className="p-6 relative group">
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCard(index)}
                      className="h-8 w-8 p-0 text-gray-500 hover:text-red-400 hover:bg-red-500/10"
                      title="Remove card"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  <div className="mb-4 flex items-center gap-2">
                    <span className="bg-white/10 text-gray-400 text-xs font-medium px-2 py-1 rounded-full">
                      Card {index + 1}
                    </span>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <label htmlFor={`front-${index}`} className="flex items-center text-sm font-medium text-gray-400">
                        <FileText className="h-3 w-3 mr-1.5" />
                        Front (Question)
                      </label>
                      <Textarea
                        id={`front-${index}`}
                        placeholder="Enter question or term..."
                        value={card.front}
                        onChange={(e) => handleCardChange(index, 'front', e.target.value)}
                        className="bg-black/20 border-white/10 text-white placeholder:text-gray-600 focus:border-purple-500/50 focus:ring-purple-500/20 min-h-[100px] resize-y"
                      />
                    </div>

                    <div className="space-y-2">
                      <label htmlFor={`back-${index}`} className="flex items-center text-sm font-medium text-gray-400">
                        <FileText className="h-3 w-3 mr-1.5" />
                        Back (Answer)
                      </label>
                      <Textarea
                        id={`back-${index}`}
                        placeholder="Enter answer or definition..."
                        value={card.back}
                        onChange={(e) => handleCardChange(index, 'back', e.target.value)}
                        className="bg-black/20 border-white/10 text-white placeholder:text-gray-600 focus:border-purple-500/50 focus:ring-purple-500/20 min-h-[100px] resize-y"
                      />
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-white/5">
                    <div className="space-y-2">
                      <label htmlFor={`hint-${index}`} className="flex items-center text-sm font-medium text-gray-500">
                        <HelpCircle className="h-3 w-3 mr-1.5" />
                        Hint (Optional)
                      </label>
                      <Input
                        id={`hint-${index}`}
                        placeholder="Add a helpful hint..."
                        value={card.hint || ''}
                        onChange={(e) => handleCardChange(index, 'hint', e.target.value)}
                        className="bg-black/20 border-white/10 text-gray-300 placeholder:text-gray-600 focus:border-blue-500/50 focus:ring-blue-500/20 h-9 text-sm"
                      />
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <motion.div layout>
          <Button
            variant="outline"
            onClick={addCard}
            className="w-full border-dashed border-white/20 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white py-8 h-auto group"
          >
            <div className="flex flex-col items-center gap-2">
              <div className="p-2 rounded-full bg-white/5 group-hover:bg-white/10 transition-colors">
                <Plus className="h-6 w-6" />
              </div>
              <span className="font-medium">Add New Card</span>
            </div>
          </Button>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default function FlashcardEditPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    }>
      <FlashcardEditorEnhanced />
    </Suspense>
  )
}