'use client'

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Plus,
  BookOpen,
  Trash2,
  ChevronDown,
  SortAsc,
  Clock,
  Search,
  FolderPlus,
  Folders,
  Tag,
  CircleEllipsis,
  PenLine,
  Play,
  Copy,
  Grid,
  List,
  Sparkles,
  ArrowRight,
  Library
} from "lucide-react";
import { apiGet, apiDelete } from "@/lib/api-utils";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/ui/GlassCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

interface Flashcard {
  id?: string;
  front: string;
  back: string;
  hint?: string;
}

interface FlashcardDeck {
  id: string;
  title: string;
  name?: string;  // Add this to handle API responses
  cards: Flashcard[];
  nickname?: string; // From the API
  card_count?: number;
  created_at?: string;
  updated_at?: string;
  description?: string;
  tags?: string[];
  last_studied?: string;
}

// Simple inline toast implementation
interface ToastProps {
  title?: string;
  description?: string;
}

// Sorting types
type SortOption = 'recent' | 'alphabetical' | 'last-studied' | 'card-count';
type ViewMode = 'grid' | 'list';

export default function FlashcardsPage() {
  const [decks, setDecks] = useState<FlashcardDeck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedDeck, setSelectedDeck] = useState<FlashcardDeck | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState<boolean>(false);
  const [showCreateDialog, setShowCreateDialog] = useState<boolean>(false);
  const [newDeckName, setNewDeckName] = useState<string>('');
  const [newDeckDescription, setNewDeckDescription] = useState<string>('');
  const router = useRouter();

  // Inline toast function
  const toast = ({ title, description }: ToastProps) => {
    // Simple alert fallback without actual UI toast
    if (title && description) {
      console.log(`${title}: ${description}`);
      // In a real app, use a proper toast component
    }
  };

  // Load decks from API
  useEffect(() => {
    async function fetchDecks() {
      setIsLoading(true);
      setError(null);

      const response = await apiGet<FlashcardDeck[]>('/api/flashcard-decks');

      if (response.error) {
        setError(response.error);
        setIsLoading(false);
        return;
      }

      if (response.data) {
        const fetchedDecks = response.data.map(deck => ({
          id: deck.id,
          title: deck.title || deck.name || deck.nickname || 'Untitled Deck',
          description: deck.description || '',
          cards: deck.cards || [],
          card_count: deck.card_count || 0,
          created_at: deck.created_at,
          updated_at: deck.updated_at,
          tags: [] // Default tags
        }));

        setDecks(fetchedDecks);
      }

      setIsLoading(false);
    }

    fetchDecks();
  }, []);

  // Filter decks based on search query
  const filteredDecks = decks.filter(deck => {
    if (!searchQuery) return true;
    return deck.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (deck.description && deck.description.toLowerCase().includes(searchQuery.toLowerCase()));
  });

  // Sort decks based on current sort option
  const sortedDecks = [...filteredDecks].sort((a, b) => {
    if (sortBy === 'alphabetical') {
      return a.title.localeCompare(b.title);
    } else if (sortBy === 'card-count') {
      return (b.card_count || 0) - (a.card_count || 0);
    } else if (sortBy === 'last-studied') {
      // Sort by last studied date if available, otherwise use updated_at
      const dateA = a.last_studied || a.updated_at || a.created_at || '';
      const dateB = b.last_studied || b.updated_at || b.created_at || '';
      return dateB.localeCompare(dateA);
    } else {
      // Sort by updated_at or created_at (most recent first)
      const dateA = a.updated_at || a.created_at || '';
      const dateB = b.updated_at || b.created_at || '';
      return dateB.localeCompare(dateA);
    }
  });

  const handleDeleteDeck = async () => {
    if (!selectedDeck) return;

    const response = await apiDelete<{ message: string }>(`/api/flashcard-decks/${selectedDeck.id}`);

    if (response.error) {
      toast({
        title: "Error deleting deck",
        description: response.error,
      });
      setShowDeleteDialog(false);
      return;
    }

    setDecks(prevDecks => prevDecks.filter(deck => deck.id !== selectedDeck.id));
    setShowDeleteDialog(false);

    toast({
      title: "Deck deleted",
      description: "The flashcard deck has been deleted.",
    });
  };

  const handleCreateDeck = async () => {
    if (newDeckName.trim() === '') {
      toast({
        title: "Deck name required",
        description: "Please provide a name for your deck."
      });
      return;
    }

    setShowCreateDialog(false);
    router.push('/dashboard/flashcards/edit/new');
  };

  const handleDuplicateDeck = (deck: FlashcardDeck) => {
    // TODO: Implement deck duplication functionality
    toast({
      title: "Coming soon",
      description: "Deck duplication will be available soon."
    });
  };

  const handleSort = (option: SortOption) => {
    setSortBy(option);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1
    }
  };

  const renderGridView = () => {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {sortedDecks.map(deck => (
          <motion.div key={deck.id} variants={itemVariants}>
            <GlassCard className="h-full flex flex-col group hover:border-blue-500/30 transition-colors">
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 group-hover:scale-110 transition-transform duration-300">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white hover:bg-white/10">
                        <CircleEllipsis className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800 text-gray-200">
                      <DropdownMenuItem onClick={() => router.push(`/dashboard/flashcards/study/${deck.id}`)} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                        <Play className="h-4 w-4 mr-2" /> Study
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => router.push(`/dashboard/flashcards/edit/${deck.id}`)} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                        <PenLine className="h-4 w-4 mr-2" /> Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleDuplicateDeck(deck)} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                        <Copy className="h-4 w-4 mr-2" /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-gray-800" />
                      <DropdownMenuItem
                        className="text-red-400 focus:bg-red-900/20 focus:text-red-300 cursor-pointer"
                        onClick={() => {
                          setSelectedDeck(deck);
                          setShowDeleteDialog(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <h3 className="text-lg font-semibold text-white mb-1 truncate" title={deck.title}>{deck.title}</h3>
                <p className="text-sm text-gray-400 line-clamp-2 mb-4 h-10">
                  {deck.description || 'No description provided'}
                </p>

                <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Folders className="h-3 w-3" />
                    {deck.card_count} cards
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {deck.updated_at ? new Date(deck.updated_at).toLocaleDateString() : 'New'}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white/5 border-t border-white/5">
                <Button
                  onClick={() => router.push(`/dashboard/flashcards/study/${deck.id}`)}
                  className="w-full bg-blue-600/80 hover:bg-blue-600 text-white border-0"
                  size="sm"
                >
                  <Play className="h-3 w-3 mr-2" /> Study Now
                </Button>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    );
  };

  const renderListView = () => {
    return (
      <div className="flex flex-col space-y-3">
        {sortedDecks.map(deck => (
          <motion.div key={deck.id} variants={itemVariants}>
            <GlassCard className="p-4 hover:bg-white/5 transition-colors group">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-4 flex-grow mr-4 min-w-0">
                  <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-lg font-medium text-white truncate">{deck.title}</h3>
                    <p className="text-sm text-gray-400 truncate max-w-md">
                      {deck.description || 'No description'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden md:flex flex-col items-end mr-4 text-right">
                    <span className="text-sm font-medium text-gray-300">{deck.card_count} cards</span>
                    <span className="text-xs text-gray-500">
                      {deck.updated_at ? new Date(deck.updated_at).toLocaleDateString() : 'Never updated'}
                    </span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/dashboard/flashcards/edit/${deck.id}`)}
                    className="border-white/10 bg-transparent hover:bg-white/10 text-gray-300"
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => router.push(`/dashboard/flashcards/study/${deck.id}`)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    Study
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-white hover:bg-white/10">
                        <CircleEllipsis className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800 text-gray-200">
                      <DropdownMenuItem onClick={() => handleDuplicateDeck(deck)} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                        <Copy className="h-4 w-4 mr-2" /> Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-gray-800" />
                      <DropdownMenuItem
                        className="text-red-400 focus:bg-red-900/20 focus:text-red-300 cursor-pointer"
                        onClick={() => {
                          setSelectedDeck(deck);
                          setShowDeleteDialog(true);
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="container px-4 py-8 max-w-7xl mx-auto flex items-center justify-center min-h-[60vh]">
        <LoadingSpinner size="lg" text="Loading flashcard decks..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container px-4 py-8 max-w-7xl mx-auto">
        <GlassCard className="p-8 text-center max-w-md mx-auto">
          <div className="text-red-400 mb-2 font-medium">Error loading flashcard decks</div>
          <p className="text-gray-400 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()} variant="outline" className="border-white/10 hover:bg-white/5">
            Try Again
          </Button>
        </GlassCard>
      </div>
    );
  }

  return (
    <motion.div
      className="container px-4 py-8 max-w-7xl mx-auto"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
              <Library className="h-6 w-6" />
            </div>
            <h1 className="text-3xl font-bold text-white">Flashcards</h1>
          </div>
          <p className="text-gray-400 max-w-2xl">
            Create and study your flashcard decks to master any subject.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => setShowCreateDialog(true)} className="bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white shadow-lg shadow-blue-500/20 border-0">
            <Plus className="mr-2 h-4 w-4" />
            Create Deck
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between mb-6 sticky top-20 z-10 bg-gray-950/80 backdrop-blur-md p-4 rounded-xl border border-white/5 -mx-4 md:mx-0">
        <div className="relative w-full md:w-auto md:flex-grow max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search decks..."
            className="pl-9 w-full bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-blue-500/50 focus:ring-blue-500/20"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="flex items-center bg-white/5 border-white/10 text-gray-300 hover:bg-white/10 hover:text-white">
                <SortAsc className="h-4 w-4 mr-2" />
                <span className="mr-1">
                  {sortBy === 'recent' ? 'Recently Updated' :
                    sortBy === 'alphabetical' ? 'Alphabetical' :
                      sortBy === 'card-count' ? 'Card Count' : 'Last Studied'}
                </span>
                <ChevronDown className="h-3 w-3 ml-1 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800 text-gray-200">
              <DropdownMenuItem onClick={() => handleSort('recent')} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                <Clock className="mr-2 h-4 w-4" />
                <span>Recently Updated</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSort('alphabetical')} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                <SortAsc className="mr-2 h-4 w-4" />
                <span>Alphabetical</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSort('card-count')} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                <Folders className="mr-2 h-4 w-4" />
                <span>Card Count</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSort('last-studied')} className="focus:bg-gray-800 focus:text-white cursor-pointer">
                <Clock className="mr-2 h-4 w-4" />
                <span>Last Studied</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex border border-white/10 rounded-md bg-white/5 p-0.5">
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-sm",
                viewMode === 'grid' ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"
              )}
              onClick={() => setViewMode('grid')}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-8 w-8 rounded-sm",
                viewMode === 'list' ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"
              )}
              onClick={() => setViewMode('list')}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {sortedDecks.length === 0 ? (
        <GlassCard className="p-12 text-center flex flex-col items-center justify-center min-h-[400px]">
          <div className="bg-white/5 p-6 rounded-full mb-6 ring-1 ring-white/10">
            <BookOpen className="h-12 w-12 text-gray-500" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No flashcard decks yet</h3>
          <p className="text-gray-400 mb-8 max-w-md">
            Create your first flashcard deck to start studying more effectively. You can create manually or use AI to generate cards.
          </p>
          <Button onClick={() => setShowCreateDialog(true)} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Create Your First Deck
          </Button>
        </GlassCard>
      ) : (
        <motion.div variants={containerVariants}>
          <Tabs defaultValue="all" className="mb-6">
            <TabsList className="bg-white/5 border border-white/10 text-gray-400">
              <TabsTrigger value="all" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">All Decks ({decks.length})</TabsTrigger>
              <TabsTrigger value="recent" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">Recently Studied</TabsTrigger>
              <TabsTrigger value="favorites" className="data-[state=active]:bg-white/10 data-[state=active]:text-white">Favorites</TabsTrigger>
            </TabsList>
            <TabsContent value="all" className="pt-4 mt-0">
              {viewMode === 'grid' ? renderGridView() : renderListView()}
            </TabsContent>
            <TabsContent value="recent" className="pt-4 mt-0">
              <GlassCard className="p-12 text-center">
                <p className="text-gray-500">
                  Recent decks will appear here after you study them
                </p>
              </GlassCard>
            </TabsContent>
            <TabsContent value="favorites" className="pt-4 mt-0">
              <GlassCard className="p-12 text-center">
                <p className="text-gray-500">
                  Favorite decks will appear here when you mark them as favorites
                </p>
              </GlassCard>
            </TabsContent>
          </Tabs>
        </motion.div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="bg-gray-900 border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle>Delete Flashcard Deck</DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to delete "{selectedDeck?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="border-white/10 bg-transparent hover:bg-white/10 text-white">
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteDeck} className="bg-red-600 hover:bg-red-700">
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Deck Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="bg-gray-900 border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle>Create New Flashcard Deck</DialogTitle>
            <DialogDescription className="text-gray-400">
              Give your new flashcard deck a name and optional description.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-300">Deck Name</Label>
              <Input
                id="name"
                placeholder="Enter a name for your deck"
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                autoFocus
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-blue-500/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-300">Description (optional)</Label>
              <Input
                id="description"
                placeholder="Add a description for your deck"
                value={newDeckDescription}
                onChange={(e) => setNewDeckDescription(e.target.value)}
                className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-blue-500/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} className="border-white/10 bg-transparent hover:bg-white/10 text-white">
              Cancel
            </Button>
            <Button onClick={handleCreateDeck} className="bg-blue-600 hover:bg-blue-700 text-white">
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}