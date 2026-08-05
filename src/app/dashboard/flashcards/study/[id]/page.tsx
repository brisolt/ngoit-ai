'use client'

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, RotateCcw, ChevronRight, ChevronLeft, HelpCircle, Check, X, Trophy, Star, StarOff, Shuffle, Maximize2, Minimize2, MoreVertical, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { GlassCard } from "@/components/ui/GlassCard";
import { GradientButton } from "@/components/ui/GradientButton";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import confetti from 'canvas-confetti';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { motion, AnimatePresence } from "framer-motion";

interface Flashcard {
  id: string;
  card_front: string;
  card_back: string;
  hint?: string | null;
}

interface FlashcardDeck {
  id: string;
  name: string;
  title?: string;
  description?: string;
  card_count?: number;
}

interface CardResult {
  id: string;
  isCorrect: boolean | null;
  skipped: boolean;
  index: number;
  starred: boolean;
}

export default function StudyPage() {
  const params = useParams();
  const router = useRouter();
  const deckId = params?.id as string;

  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [originalCards, setOriginalCards] = useState<Flashcard[]>([]); // Keep original order
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reviewedCards, setReviewedCards] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<CardResult[]>([]);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [activeTab, setActiveTab] = useState<string>("cards");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [studyOrder, setStudyOrder] = useState<"ordered" | "random" | "starred">("ordered");
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  // Fetch deck and cards
  useEffect(() => {
    async function fetchDeckAndCards() {
      setIsLoading(true);
      try {
        // Fetch deck details
        const deckRes = await fetch(`/api/flashcard-decks/${deckId}`);
        const deckData = await deckRes.json();

        // Fetch cards for this deck
        const cardsRes = await fetch(`/api/flashcard-decks/${deckId}/cards`);
        const cardsData = await cardsRes.json();

        // Fetch starred cards for this deck
        const starredRes = await fetch(`/api/flashcard-decks/starred?deckId=${deckId}`);
        const starredData = await starredRes.json();

        // Create a set of starred card IDs for easier lookup
        const starredCardIds = new Set(starredData.map((card: Flashcard) => card.id));

        setDeck(deckData);
        setCards(cardsData);
        setOriginalCards(cardsData); // Keep a copy of the original card order

        // Initialize results array with starred status from database
        const initialResults = cardsData.map((card: Flashcard, index: number) => ({
          id: card.id,
          isCorrect: null,
          skipped: false,
          starred: starredCardIds.has(card.id), // Set starred based on data from API
          index
        }));
        setResults(initialResults);

        calculateProgress();
      } catch (error) {
        console.error('Error fetching flashcards:', error);
      } finally {
        setIsLoading(false);
      }
    }

    if (deckId) {
      fetchDeckAndCards();
    }
  }, [deckId]);

  // Update progress whenever currentCardIndex changes
  useEffect(() => {
    // Calculate progress based on current card index
    const progressPercentage = cards.length > 0
      ? (currentCardIndex / (cards.length - 1)) * 100
      : 0;

    // Clamp progress between 0 and 100
    const clampedProgress = Math.min(100, Math.max(0, progressPercentage));
    setProgress(clampedProgress);
  }, [currentCardIndex, cards.length]);

  // Functions to handle card flipping and navigation
  const flipCard = useCallback(() => {
    setIsFlipped(!isFlipped);
  }, [isFlipped]);

  const calculateProgress = useCallback(() => {
    const progressPercentage = cards.length > 0
      ? (currentCardIndex / (cards.length - 1)) * 100
      : 0;

    // Clamp progress between 0 and 100
    const clampedProgress = Math.min(100, Math.max(0, progressPercentage));
    setProgress(clampedProgress);
  }, [currentCardIndex, cards.length]);

  const triggerConfetti = () => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 2,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#8b5cf6', '#3b82f6', '#06b6d4']
      });
      confetti({
        particleCount: 2,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#8b5cf6', '#3b82f6', '#06b6d4']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    frame();
  };

  const shuffleCards = useCallback(() => {
    setLoadingAction('shuffling');

    // Create a copy of the cards array to shuffle
    const cardsCopy = [...cards];

    // Fisher-Yates shuffle algorithm
    for (let i = cardsCopy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cardsCopy[i], cardsCopy[j]] = [cardsCopy[j], cardsCopy[i]];
    }

    // Update the cards array with the shuffled version
    setCards(cardsCopy);

    // Create new results array that maps to the shuffled cards
    const newResults = cardsCopy.map((card, index) => {
      // Find the corresponding original result
      const originalResult = results.find(r => r.id === card.id);
      return {
        ...originalResult!,
        index // Update the index in the original results
      };
    });

    setResults(newResults);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setStudyOrder("random");
    setLoadingAction(null);
  }, [cards, results]);

  const resetOrder = useCallback(() => {
    setLoadingAction('resetting');

    // Restore original card order
    setCards([...originalCards]);

    // Create new results array that maps to the original order
    const newResults = originalCards.map((card, index) => {
      const originalResult = results.find(r => r.id === card.id);
      return {
        ...originalResult!,
        index
      };
    });

    setResults(newResults);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setStudyOrder("ordered");
    setLoadingAction(null);
  }, [originalCards, results]);

  const nextCard = useCallback(() => {
    // Check if the current card should be marked as skipped
    if (!reviewedCards.has(cards[currentCardIndex]?.id) && !isFlipped) {
      // Card wasn't flipped or answered, mark as skipped
      const cardId = cards[currentCardIndex].id;

      // Update results
      const newResults = [...results];
      const resultIndex = newResults.findIndex(r => r.id === cardId);
      if (resultIndex !== -1) {
        newResults[resultIndex].skipped = true;
      }
      setResults(newResults);

      // Update reviewed cards
      const newReviewed = new Set(reviewedCards);
      newReviewed.add(cardId);
      setReviewedCards(newReviewed);
    }

    // Proceed to next card
    if (currentCardIndex < cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setIsFlipped(false);
      setShowHint(false);
    } else if (currentCardIndex === cards.length - 1) {
      // At the end of the deck - show completion dialog
      setShowCompletionDialog(true);
      triggerConfetti();
    }
  }, [currentCardIndex, cards, isFlipped, reviewedCards, results]);

  const prevCard = useCallback(() => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(currentCardIndex - 1);
      setIsFlipped(false);
      setShowHint(false);
    }
  }, [currentCardIndex]);

  const toggleHint = () => setShowHint(!showHint);

  const toggleStarred = useCallback(async () => {
    if (!cards[currentCardIndex]) return;

    const cardId = cards[currentCardIndex].id;

    // Update results locally first for immediate UI feedback
    const newResults = [...results];
    const resultIndex = newResults.findIndex(r => r.id === cardId);
    if (resultIndex !== -1) {
      const newStarredValue = !newResults[resultIndex].starred;
      newResults[resultIndex].starred = newStarredValue;
      setResults(newResults);

      // Save to the database
      try {
        const response = await fetch('/api/flashcard-decks/card/star', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            flashcardId: cardId,
            deckId: deckId,
            starred: newStarredValue
          })
        });

        if (!response.ok) {
          console.error('Error saving starred status:', await response.json());
          // Revert the UI change if the API call failed
          newResults[resultIndex].starred = !newStarredValue;
          setResults(newResults);
        }
      } catch (error) {
        console.error('Error saving starred status:', error);
        // Revert the UI change if the API call failed
        newResults[resultIndex].starred = !newStarredValue;
        setResults(newResults);
      }
    }
  }, [cards, currentCardIndex, results, deckId]);

  const markCorrect = useCallback(() => {
    if (!cards[currentCardIndex]) return;

    const cardId = cards[currentCardIndex].id;

    // Update results
    const newResults = [...results];
    const resultIndex = newResults.findIndex(r => r.id === cardId);
    if (resultIndex !== -1) {
      // Only count if this is the first time marking this card
      if (newResults[resultIndex].isCorrect === null) {
        setCorrectCount(prev => prev + 1);
      }
      newResults[resultIndex].isCorrect = true;
      newResults[resultIndex].skipped = false; // Ensure it's not marked as skipped
    }
    setResults(newResults);

    // Update progress
    const newReviewed = new Set(reviewedCards);
    newReviewed.add(cardId);
    setReviewedCards(newReviewed);
    calculateProgress();

    // Move to next card
    nextCard();
  }, [cards, currentCardIndex, results, reviewedCards, nextCard]);

  const markIncorrect = useCallback(() => {
    if (!cards[currentCardIndex]) return;

    const cardId = cards[currentCardIndex].id;

    // Update results
    const newResults = [...results];
    const resultIndex = newResults.findIndex(r => r.id === cardId);
    if (resultIndex !== -1) {
      // Only count if this is the first time marking this card
      if (newResults[resultIndex].isCorrect === null) {
        setIncorrectCount(prev => prev + 1);
      }
      newResults[resultIndex].isCorrect = false;
      newResults[resultIndex].skipped = false; // Ensure it's not marked as skipped
    }
    setResults(newResults);

    // Update progress
    const newReviewed = new Set(reviewedCards);
    newReviewed.add(cardId);
    setReviewedCards(newReviewed);
    calculateProgress();

    // Move to next card
    nextCard();
  }, [cards, currentCardIndex, results, reviewedCards, nextCard]);

  const resetStudySession = () => {
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setShowHint(false);
    setReviewedCards(new Set());
    setCorrectCount(0);
    setIncorrectCount(0);

    // Reset results
    const resetResults = results.map(result => ({
      ...result,
      isCorrect: null,
      skipped: false
    }));
    setResults(resetResults);

    calculateProgress();
    setShowCompletionDialog(false);
  };

  const handleBack = () => {
    router.push('/dashboard/flashcards');
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Filter for starred cards only
  const studyStarredOnly = useCallback(async () => {
    setLoadingAction('filtering');

    try {
      // Get the current starred cards from results
      const starredCardIds = results
        .filter(r => r.starred)
        .map(r => r.id);

      if (starredCardIds.length === 0) {
        alert("No cards have been starred yet.");
        setLoadingAction(null);
        return;
      }

      // Filter cards to only include starred ones
      const starredCards = originalCards.filter(card =>
        starredCardIds.includes(card.id)
      );

      // Create a new results array for the starred cards
      const newResults = starredCards.map((card, index) => {
        const originalResult = results.find(r => r.id === card.id);
        return {
          ...originalResult!,
          index
        };
      });

      // Update state
      setCards(starredCards);
      setResults(newResults);
      setCurrentCardIndex(0);
      setIsFlipped(false);
      setStudyOrder("starred");
    } catch (error) {
      console.error("Error filtering starred cards:", error);
    } finally {
      setLoadingAction(null);
    }
  }, [results, originalCards]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        prevCard();
      } else if (e.key === 'ArrowRight') {
        if (isFlipped) {
          markCorrect();
        } else {
          nextCard();
        }
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault(); // Prevent page scrolling
        flipCard();
      } else if (e.key === 'ArrowUp') {
        if (isFlipped) {
          markCorrect();
        }
      } else if (e.key === 'ArrowDown') {
        if (isFlipped) {
          markIncorrect();
        }
      } else if (e.key === 's') {
        toggleStarred();
      } else if (e.key === 'f') {
        toggleFullscreen();
      } else if (e.key === 'h') {
        toggleHint();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [flipCard, nextCard, prevCard, isFlipped, markCorrect, markIncorrect, toggleStarred]);

  // Show loading state overlay during actions
  if (loadingAction) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-gray-900/50 border border-white/10 rounded-xl p-8 text-center backdrop-blur-md">
          <LoadingSpinner size="md" text={
            loadingAction === 'shuffling' ? "Shuffling cards..." :
              loadingAction === 'resetting' ? "Resetting card order..." :
                loadingAction === 'filtering' ? "Filtering cards..." :
                  "Loading..."
          } />
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading flashcards..." />
      </div>
    );
  }

  // No cards state
  if (cards.length === 0) {
    return (
      <div className="min-h-screen p-4 md:p-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <Button variant="ghost" onClick={handleBack} className="flex items-center text-gray-400 hover:text-white hover:bg-white/10 pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Flashcards
            </Button>
          </div>

          <GlassCard className="p-12 text-center">
            <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
              <HelpCircle className="h-8 w-8 text-gray-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-4">No Flashcards Found</h2>
            <p className="text-gray-400 mb-8 max-w-md mx-auto">This deck doesn&apos;t have any flashcards yet. Add some cards to start studying!</p>
            <GradientButton onClick={() => router.push(`/dashboard/flashcards/edit/${deckId}`)}>
              Add Flashcards
            </GradientButton>
          </GlassCard>
        </div>
      </div>
    );
  }

  const currentCard = cards[currentCardIndex];
  const completionRate = (reviewedCards.size / cards.length) * 100;
  const accuracy = correctCount > 0 ? (correctCount / (correctCount + incorrectCount) * 100) : 0;
  const isStarred = results.find(r => r.id === currentCard?.id)?.starred || false;

  return (
    <div className={cn(
      "min-h-screen transition-colors duration-300",
      isFullscreen ? "fixed inset-0 z-50 bg-[#030014]" : ""
    )}>
      <div className={cn("container mx-auto px-4 py-6", isFullscreen && "h-screen flex flex-col")}>
        {/* Header Controls */}
        <div className="flex justify-between items-center mb-6">
          {!isFullscreen && (
            <Button variant="ghost" onClick={handleBack} className="flex items-center text-gray-400 hover:text-white hover:bg-white/10 pl-0">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Flashcards
            </Button>
          )}

          <div className={cn("flex items-center gap-2", isFullscreen && "ml-auto")}>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleFullscreen}
              className="text-gray-400 hover:text-white hover:bg-white/10"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4 mr-2" /> : <Maximize2 className="h-4 w-4 mr-2" />}
              {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white">
                  <Settings className="h-4 w-4 mr-2" />
                  Options
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="bg-[#0A0A0F] border-white/10 text-gray-300">
                <DropdownMenuItem onClick={resetStudySession} className="focus:bg-white/10 focus:text-white cursor-pointer">
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset Session
                </DropdownMenuItem>
                <DropdownMenuItem onClick={shuffleCards} className="focus:bg-white/10 focus:text-white cursor-pointer">
                  <Shuffle className="h-4 w-4 mr-2" />
                  Shuffle Cards
                </DropdownMenuItem>
                {studyOrder === "random" && (
                  <DropdownMenuItem onClick={resetOrder} className="focus:bg-white/10 focus:text-white cursor-pointer">
                    <ChevronRight className="h-4 w-4 mr-2" />
                    Reset to Order
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={studyStarredOnly} className="focus:bg-white/10 focus:text-white cursor-pointer">
                  <Star className="h-4 w-4 mr-2" />
                  Study Starred Only
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white">
                  <HelpCircle className="h-4 w-4 mr-2" />
                  Help
                </Button>
              </SheetTrigger>
              <SheetContent className="bg-[#0A0A0F] border-white/10 text-gray-300">
                <SheetHeader>
                  <SheetTitle className="text-white">Study Tips & Keyboard Shortcuts</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <h3 className="text-sm font-semibold mb-3 text-purple-400">Keyboard Shortcuts</h3>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <div className="text-gray-400">Space</div>
                    <div>Flip card</div>
                    <div className="text-gray-400">← / →</div>
                    <div>Prev / Next card</div>
                    <div className="text-gray-400">↑</div>
                    <div>Mark correct (flipped)</div>
                    <div className="text-gray-400">↓</div>
                    <div>Mark incorrect (flipped)</div>
                    <div className="text-gray-400">S</div>
                    <div>Star/unstar card</div>
                    <div className="text-gray-400">F</div>
                    <div>Toggle fullscreen</div>
                    <div className="text-gray-400">H</div>
                    <div>Show/hide hint</div>
                  </div>
                </div>
                <div className="mt-8">
                  <h3 className="text-sm font-semibold mb-3 text-purple-400">Study Tips</h3>
                  <ul className="space-y-2 text-sm text-gray-400">
                    <li className="flex gap-2"><span className="text-purple-500">•</span> Star difficult cards to study them separately</li>
                    <li className="flex gap-2"><span className="text-purple-500">•</span> Shuffle cards to enhance memory retention</li>
                    <li className="flex gap-2"><span className="text-purple-500">•</span> Review incorrect answers more often</li>
                  </ul>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Title & Progress */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">{deck?.name || deck?.title}</h1>
          <div className="flex justify-between items-center mb-2 text-sm text-gray-400">
            <span>Progress</span>
            <span>Card {currentCardIndex + 1} of {cards.length}</span>
          </div>
          <Progress value={progress} className="h-1.5 bg-white/10" indicatorClassName="bg-gradient-to-r from-purple-500 to-blue-500" />
        </div>

        <Tabs defaultValue="cards" value={activeTab} onValueChange={setActiveTab} className={cn("w-full flex flex-col", isFullscreen && "flex-1")}>
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-8 bg-white/5 border border-white/10">
            <TabsTrigger value="cards" className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-gray-400">Cards</TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-gray-400">Stats</TabsTrigger>
          </TabsList>

          <TabsContent value="cards" className={cn("focus:outline-none", isFullscreen && "flex-1 flex flex-col justify-center")}>
            <div className="mx-auto w-full max-w-3xl perspective-1000">
              {/* Card Container */}
              <div
                className="relative w-full aspect-[3/2] min-h-[400px] cursor-pointer group"
                onClick={flipCard}
              >
                <motion.div
                  className="w-full h-full relative [transform-style:preserve-3d]"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                >
                  {/* Front of Card */}
                  <GlassCard className="absolute inset-0 [backface-visibility:hidden] flex flex-col p-0 overflow-hidden border-white/10 bg-black/40 backdrop-blur-xl">
                    <div className="p-4 flex justify-between items-start border-b border-white/5">
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Question</div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn("hover:bg-white/10", isStarred ? "text-yellow-400" : "text-gray-500 hover:text-yellow-400")}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStarred();
                        }}
                      >
                        {isStarred ? <Star className="h-5 w-5 fill-yellow-400" /> : <Star className="h-5 w-5" />}
                      </Button>
                    </div>

                    <div className="flex-1 flex items-center justify-center p-8 text-center overflow-y-auto custom-scrollbar">
                      <div className="w-full">
                        <h3 className="text-2xl md:text-3xl font-medium text-white leading-relaxed">
                          {currentCard?.card_front}
                        </h3>

                        <AnimatePresence>
                          {currentCard?.hint && showHint && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg mx-auto max-w-md"
                            >
                              <p className="text-sm text-blue-300">Hint: {currentCard.hint}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    <div className="p-4 border-t border-white/5 flex justify-between items-center bg-white/5">
                      <div className="text-sm text-gray-500">
                        Tap to flip
                      </div>
                      {currentCard?.hint && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-500/10"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleHint();
                          }}
                        >
                          <HelpCircle className="h-4 w-4 mr-2" />
                          {showHint ? "Hide Hint" : "Show Hint"}
                        </Button>
                      )}
                    </div>
                  </GlassCard>

                  {/* Back of Card */}
                  <GlassCard
                    className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] flex flex-col p-0 overflow-hidden border-white/10 bg-black/40 backdrop-blur-xl"
                  >
                    <div className="p-4 flex justify-between items-start border-b border-white/5">
                      <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">Answer</div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn("hover:bg-white/10", isStarred ? "text-yellow-400" : "text-gray-500 hover:text-yellow-400")}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStarred();
                        }}
                      >
                        {isStarred ? <Star className="h-5 w-5 fill-yellow-400" /> : <Star className="h-5 w-5" />}
                      </Button>
                    </div>

                    <div className="flex-1 flex items-center justify-center p-8 text-center overflow-y-auto custom-scrollbar">
                      <div className="text-xl md:text-2xl text-white/90 leading-relaxed">
                        {currentCard?.card_back}
                      </div>
                    </div>

                    <div className="p-6 border-t border-white/5 bg-white/5">
                      <div className="flex gap-4 justify-center">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            markIncorrect();
                          }}
                          variant="outline"
                          className="flex-1 max-w-[160px] border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:border-red-500/50 h-12"
                        >
                          <X className="h-5 w-5 mr-2" />
                          Incorrect
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            markCorrect();
                          }}
                          className="flex-1 max-w-[160px] bg-green-600 hover:bg-green-700 text-white border-0 h-12"
                        >
                          <Check className="h-5 w-5 mr-2" />
                          Correct
                        </Button>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              </div>

              {/* Navigation Controls */}
              <div className="flex justify-between items-center mt-8">
                <Button
                  variant="ghost"
                  onClick={prevCard}
                  disabled={currentCardIndex === 0}
                  className="text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30"
                >
                  <ChevronLeft className="h-5 w-5 mr-1" />
                  Previous
                </Button>

                <div className="text-sm text-gray-500 font-medium">
                  {isFlipped ? "Rate your recall" : "Tap card to see answer"}
                </div>

                <Button
                  variant="ghost"
                  onClick={nextCard}
                  disabled={isFlipped} // Disable next if flipped (force rating) or handle logic differently
                  className={cn("text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-30", isFlipped && "invisible")}
                >
                  Next
                  <ChevronRight className="h-5 w-5 ml-1" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="list" className="focus:outline-none">
            {/* List view implementation if needed, but user didn't ask for it specifically in the prompt, keeping it simple or implementing if it was there */}
            {/* The original file had a 'list' tab content but the new TabsList only has 'cards' and 'stats'. I'll stick to cards and stats for now as per the rewrite plan. */}
          </TabsContent>

          <TabsContent value="stats" className="focus:outline-none">
            <div className="max-w-4xl mx-auto">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <GlassCard className="p-6 text-center flex flex-col items-center justify-center">
                  <div className="text-sm text-gray-400 mb-1">Total Cards</div>
                  <div className="text-3xl font-bold text-white">{cards.length}</div>
                </GlassCard>
                <GlassCard className="p-6 text-center flex flex-col items-center justify-center bg-green-500/5 border-green-500/20">
                  <div className="text-sm text-green-400 mb-1">Correct</div>
                  <div className="text-3xl font-bold text-green-500">{correctCount}</div>
                </GlassCard>
                <GlassCard className="p-6 text-center flex flex-col items-center justify-center bg-red-500/5 border-red-500/20">
                  <div className="text-sm text-red-400 mb-1">Incorrect</div>
                  <div className="text-3xl font-bold text-red-500">{incorrectCount}</div>
                </GlassCard>
                <GlassCard className="p-6 text-center flex flex-col items-center justify-center">
                  <div className="text-sm text-gray-400 mb-1">Accuracy</div>
                  <div className="text-3xl font-bold text-blue-400">{accuracy.toFixed(1)}%</div>
                </GlassCard>
              </div>

              <GlassCard className="p-8">
                <h3 className="text-lg font-medium text-white mb-6">Session Progress</h3>

                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-400">Completion</span>
                      <span className="text-white">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-white/10" indicatorClassName="bg-gradient-to-r from-purple-500 to-blue-500" />
                    <div className="text-xs text-gray-500 mt-2 text-right">
                      {reviewedCards.size} of {cards.length} cards reviewed
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Skipped</span>
                        <span className="text-white font-medium">{results.filter(r => r.skipped).length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Starred</span>
                        <span className="text-white font-medium">{results.filter(r => r.starred).length}</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Remaining</span>
                        <span className="text-white font-medium">{results.filter(r => r.isCorrect === null && !r.skipped).length}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Mastery</span>
                        <span className={cn("font-medium", accuracy >= 80 ? "text-green-400" : accuracy >= 50 ? "text-yellow-400" : "text-red-400")}>
                          {accuracy >= 80 ? "Excellent" : accuracy >= 50 ? "Good" : "Needs Practice"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Completion Dialog */}
      <Dialog open={showCompletionDialog} onOpenChange={setShowCompletionDialog}>
        <DialogContent className="sm:max-w-md bg-[#0A0A0F] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl flex justify-center items-center gap-2 text-white">
              <Trophy className="h-8 w-8 text-yellow-500" />
              Deck Completed!
            </DialogTitle>
            <DialogDescription className="text-center text-gray-400">
              Great job! You&apos;ve completed studying this deck.
            </DialogDescription>
          </DialogHeader>

          <div className="py-6">
            <div className="flex justify-between items-center mb-3">
              <div className="text-sm font-medium text-gray-300">Completion Rate</div>
              <div className="text-sm text-white font-bold">{Math.round(completionRate)}%</div>
            </div>
            <Progress value={completionRate} className="h-2 mb-6 bg-white/10" indicatorClassName="bg-gradient-to-r from-green-500 to-emerald-500" />

            <div className="bg-white/5 rounded-xl p-4 mb-4 border border-white/10">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-green-500/10 border border-green-500/20 p-3 rounded-lg text-center">
                  <div className="text-xs text-green-400 mb-1 uppercase tracking-wider">Correct</div>
                  <div className="text-xl font-bold text-green-500">{correctCount}</div>
                </div>
                <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-center">
                  <div className="text-xs text-red-400 mb-1 uppercase tracking-wider">Incorrect</div>
                  <div className="text-xl font-bold text-red-500">{incorrectCount}</div>
                </div>
                <div className="bg-white/5 border border-white/10 p-3 rounded-lg text-center">
                  <div className="text-xs text-gray-400 mb-1 uppercase tracking-wider">Skipped</div>
                  <div className="text-xl font-bold text-white">{results.filter(r => r.skipped).length}</div>
                </div>
              </div>
              <div className="mt-4 text-center pt-4 border-t border-white/10">
                <div className="text-sm text-gray-400 mb-1">Overall Accuracy</div>
                <div className={cn("text-2xl font-bold", accuracy >= 70 ? "text-green-400" : "text-yellow-400")}>
                  {accuracy.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-col space-y-2 sm:space-y-0 sm:flex-row sm:gap-3">
            <Button variant="outline" onClick={resetStudySession} className="flex-1 bg-white/5 border-white/10 hover:bg-white/10 text-white">
              <RotateCcw className="h-4 w-4 mr-2" />
              Study Again
            </Button>
            <GradientButton onClick={handleBack} className="flex-1">
              Back to Decks
            </GradientButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}