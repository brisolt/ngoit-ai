'use client'

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Loader2, Search, Plus, Save, Trash2, Tag, Lightbulb, PenSquare, Clock, Sparkles, MoreVertical, FileText, ChevronLeft } from "lucide-react";
import { apiGet, apiPost, apiDelete } from "@/lib/api-utils";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Define the interface to match the API response
interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

interface SmartNotesProps {
  demoMode?: boolean;
}

export default function SmartNotesPage({ demoMode = false }: SmartNotesProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [currentNote, setCurrentNote] = useState<Note | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newTag, setNewTag] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const { toast } = useToast();

  // Fetch notes on component mount
  useEffect(() => {
    fetchNotes();
  }, []);

  // Fetch notes from the API
  const fetchNotes = async () => {
    setIsLoading(true);
    setError(null);

    const response = await apiGet<{ notes: Note[] }>('/api/smart-notes');

    if (response.error) {
      setError(`Failed to load notes: ${response.error}`);
      setIsLoading(false);
      return;
    }

    if (response.data?.notes) {
      // Ensure all notes have a tags array
      const notesWithTags = response.data.notes.map(note => ({
        ...note,
        tags: note.tags || []
      }));

      setNotes(notesWithTags);

      // Select the first note if there is one
      if (notesWithTags.length > 0 && !selectedNoteId) {
        const firstNote = notesWithTags[0];
        setSelectedNoteId(firstNote.id);
        setCurrentNote(firstNote);
      }
    } else {
      setNotes([]);
    }

    setIsLoading(false);
  };

  // When selected note changes, fetch it
  useEffect(() => {
    if (selectedNoteId) {
      fetchSelectedNote(selectedNoteId);
    }
  }, [selectedNoteId]);

  const fetchSelectedNote = async (noteId: string) => {
    setError(null);

    const response = await apiGet<{ note: Note }>(`/api/smart-notes?id=${noteId}`);

    if (response.error) {
      setError(`Failed to load note: ${response.error}`);
      return;
    }

    if (response.data?.note) {
      // Ensure note has tags array
      const noteWithTags = {
        ...response.data.note,
        tags: response.data.note.tags || []
      };

      setCurrentNote(noteWithTags);
    }
  };

  const handleNoteSelect = (noteId: string) => {
    if (selectedNoteId === noteId) return;

    // Save the current note if needed
    if (currentNote && currentNote.content) {
      saveNote();
    }

    setSelectedNoteId(noteId);
    // On mobile, close sidebar after selection
    if (window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const createNewNote = async () => {
    setIsSaving(true);
    setError(null);

    const newNoteData = {
      title: 'Untitled Note',
      content: '',
      tags: [] as string[]
    };

    const response = await apiPost<{ note: Note }, typeof newNoteData>(
      '/api/smart-notes/save',
      newNoteData
    );

    if (response.error) {
      setError(`Failed to create note: ${response.error}`);
      setIsSaving(false);
      return;
    }

    if (response.data?.note) {
      // Ensure note has tags array
      const newNote = {
        ...response.data.note,
        tags: response.data.note.tags || []
      };

      setNotes(prevNotes => [newNote, ...prevNotes]);
      setSelectedNoteId(newNote.id);
      setCurrentNote(newNote);
    }

    setIsSaving(false);
  };

  const saveNote = async () => {
    if (!currentNote) return;

    setIsSaving(true);
    setError(null);

    const updatedNote = {
      content: currentNote.content,
      title: currentNote.title,
      tags: currentNote.tags
    };

    const response = await apiPost<{ note: Note }, typeof updatedNote>(
      '/api/smart-notes/save',
      updatedNote
    );

    if (response.error) {
      setError(`Failed to save note: ${response.error}`);
      setIsSaving(false);
      return;
    }

    if (response.data?.note) {
      // Ensure note has tags array
      const savedNote = {
        ...response.data.note,
        tags: response.data.note.tags || []
      };

      // Update the note in the notes list
      setNotes(prevNotes =>
        prevNotes.map(note =>
          note.id === savedNote.id ? savedNote : note
        )
      );

      setCurrentNote(savedNote);
      toast({
        title: "Note saved",
        description: "Your changes have been saved successfully.",
      });
    }

    setIsSaving(false);
  };

  const deleteNote = async () => {
    if (!currentNote || !selectedNoteId) return;

    if (!window.confirm('Are you sure you want to delete this note?')) {
      return;
    }

    setError(null);

    const response = await apiDelete<{ success: boolean }>(`/api/smart-notes?id=${selectedNoteId}`);

    if (response.error) {
      setError(`Failed to delete note: ${response.error}`);
      return;
    }

    // Remove the note from the list
    setNotes(prevNotes => prevNotes.filter(note => note.id !== selectedNoteId));

    // Select another note or clear selection
    if (notes.length > 1) {
      const nextNoteId = notes.find(note => note.id !== selectedNoteId)?.id;
      if (nextNoteId) {
        setSelectedNoteId(nextNoteId);
      } else {
        setSelectedNoteId(null);
        setCurrentNote(null);
      }
    } else {
      setSelectedNoteId(null);
      setCurrentNote(null);
    }
  };

  const addTag = () => {
    if (!newTag.trim() || !currentNote) return;

    const tag = newTag.trim();

    if (currentNote.tags.includes(tag)) {
      setNewTag('');
      return;
    }

    setCurrentNote(prev => {
      if (!prev) return null;
      return { ...prev, tags: [...prev.tags, tag] };
    });

    setNewTag('');
  };

  const removeTag = (tagToRemove: string) => {
    if (!currentNote) return;

    setCurrentNote(prev => {
      if (!prev) return null;
      return {
        ...prev,
        tags: prev.tags.filter(tag => tag !== tagToRemove)
      };
    });
  };

  // Filter notes based on search query
  const filteredNotes = notes.filter(note => {
    const searchLower = searchQuery.toLowerCase();
    return (
      note.title.toLowerCase().includes(searchLower) ||
      note.content.toLowerCase().includes(searchLower) ||
      note.tags.some(tag => tag.toLowerCase().includes(searchLower))
    );
  });

  const generateAIContent = async () => {
    if (!currentNote) return;

    try {
      const response = await apiPost<{ suggestions: string[] }>('/api/smart-notes/suggestions', {
        noteId: currentNote.id,
        content: currentNote.content
      });

      if (response.data?.suggestions) {
        setSuggestions(response.data.suggestions);
        toast({
          title: "AI Suggestions Ready",
          description: "Check the sidebar for AI-generated suggestions.",
        });
      }
    } catch (error) {
      console.error("Error generating AI content:", error);
      toast({
        title: "Error",
        description: "Failed to generate AI suggestions.",
        variant: "destructive"
      });
    }
  };

  // Apply AI suggestion to current note
  const applySuggestion = (suggestion: string) => {
    if (!currentNote) return;

    setCurrentNote(prev => {
      if (!prev) return null;

      const newContent = prev.content + '\n\n' + suggestion;

      return {
        ...prev,
        content: newContent
      };
    });

    // Clear the suggestion that was applied
    setSuggestions(prev => prev.filter(s => s !== suggestion));
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-4rem)]">
        <LoadingSpinner size="lg" text="Loading smart notes..." />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden bg-gray-50 dark:bg-gray-900">
      {/* Sidebar */}
      <motion.div
        initial={{ width: 320, opacity: 1 }}
        animate={{
          width: isSidebarOpen ? 320 : 0,
          opacity: isSidebarOpen ? 1 : 0
        }}
        className="border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 flex flex-col overflow-hidden"
      >
        <div className="p-4 border-b border-gray-100 dark:border-gray-800">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-amber-500" />
              Smart Notes
            </h2>
            <Button
              size="sm"
              onClick={createNewNote}
              disabled={isSaving}
              className="bg-amber-500 hover:bg-amber-600 text-white h-8 w-8 p-0 rounded-full shadow-sm"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search notes..."
              className="pl-9 bg-gray-50 dark:bg-gray-800 border-none focus-visible:ring-1 focus-visible:ring-amber-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredNotes.length > 0 ? (
            filteredNotes.map(note => (
              <motion.div
                key={note.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`p-3 rounded-xl cursor-pointer transition-all duration-200 group ${selectedNoteId === note.id
                  ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 shadow-sm'
                  : 'hover:bg-gray-50 dark:hover:bg-gray-800 border border-transparent'
                  }`}
                onClick={() => handleNoteSelect(note.id)}
              >
                <h3 className={`font-semibold text-sm truncate mb-1 ${selectedNoteId === note.id ? 'text-amber-700 dark:text-amber-400' : 'text-gray-700 dark:text-gray-200'
                  }`}>
                  {note.title || 'Untitled Note'}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate mb-2">
                  {note.content.replace(/<[^>]*>/g, '').substring(0, 60) || 'No content'}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center text-[10px] text-gray-400">
                    <Clock className="h-3 w-3 mr-1" />
                    {formatDistanceToNow(new Date(note.updated_at || note.created_at), { addSuffix: true })}
                  </div>
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex gap-1">
                      {note.tags.slice(0, 2).map(tag => (
                        <span key={tag} className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] rounded-full">
                          {tag}
                        </span>
                      ))}
                      {note.tags.length > 2 && (
                        <span className="px-1.5 py-0.5 bg-gray-100 dark:bg-gray-800 text-gray-500 text-[10px] rounded-full">
                          +{note.tags.length - 2}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          ) : (
            <div className="flex flex-col items-center justify-center h-40 text-center text-gray-400">
              <FileText className="h-8 w-8 mb-2 opacity-20" />
              <p className="text-sm">{searchQuery ? 'No matching notes' : 'No notes yet'}</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-white dark:bg-gray-950 relative">
        {!isSidebarOpen && (
          <Button
            variant="ghost"
            size="sm"
            className="absolute left-4 top-4 z-10 md:hidden"
            onClick={() => setIsSidebarOpen(true)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}

        {currentNote ? (
          <>
            {/* Editor Toolbar */}
            <div className="border-b border-gray-100 dark:border-gray-800 p-4 flex justify-between items-center bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm sticky top-0 z-10">
              <div className="flex-1 mr-4">
                <Input
                  value={currentNote.title || 'Untitled Note'}
                  onChange={(e) => setCurrentNote({ ...currentNote, title: e.target.value })}
                  className="text-xl font-bold border-none shadow-none focus-visible:ring-0 px-0 bg-transparent h-auto text-gray-900 dark:text-white placeholder:text-gray-300"
                  placeholder="Note Title"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={generateAIContent}
                  className="hidden sm:flex items-center gap-2 text-amber-600 border-amber-200 hover:bg-amber-50 dark:text-amber-400 dark:border-amber-900/50 dark:hover:bg-amber-900/20"
                  disabled={isSaving}
                >
                  <Sparkles className="h-4 w-4" />
                  AI Enhance
                </Button>

                <Button
                  size="sm"
                  onClick={saveNote}
                  className="bg-gray-900 text-white hover:bg-gray-800 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-100"
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save
                </Button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={generateAIContent} className="sm:hidden">
                      <Sparkles className="h-4 w-4 mr-2" /> AI Enhance
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={deleteNote} className="text-red-600 focus:text-red-600">
                      <Trash2 className="h-4 w-4 mr-2" /> Delete Note
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
              {/* Main editor area */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8">
                <Textarea
                  value={currentNote.content}
                  onChange={(e) => setCurrentNote({ ...currentNote, content: e.target.value })}
                  placeholder="Start typing your note here..."
                  className="min-h-[500px] w-full border-none resize-none focus-visible:ring-0 text-base leading-relaxed p-0 bg-transparent text-gray-800 dark:text-gray-200 placeholder:text-gray-300"
                />
              </div>

              {/* Right sidebar (Metadata & AI) */}
              <div className="w-full md:w-72 border-t md:border-t-0 md:border-l border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 p-4 overflow-y-auto">
                <div className="space-y-6">
                  {/* Tags section */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3 flex items-center gap-2">
                      <Tag className="h-3 w-3" />
                      Tags
                    </h3>

                    <div className="flex flex-wrap gap-2 mb-3">
                      {currentNote.tags.map(tag => (
                        <Badge key={tag} variant="secondary" className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 pl-2 pr-1 py-1">
                          {tag}
                          <button
                            onClick={() => removeTag(tag)}
                            className="ml-1 p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
                          >
                            <span className="sr-only">Remove</span>
                            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </Badge>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <Input
                        placeholder="Add tag..."
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        className="h-8 text-xs bg-white dark:bg-gray-800"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addTag();
                          }
                        }}
                      />
                      <Button
                        size="sm"
                        className="h-8 px-3"
                        variant="outline"
                        onClick={addTag}
                      >
                        Add
                      </Button>
                    </div>
                  </div>

                  {/* AI Suggestions */}
                  <AnimatePresence>
                    {suggestions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-500 mb-3 flex items-center gap-2">
                          <Lightbulb className="h-3 w-3" />
                          AI Suggestions
                        </h3>

                        <div className="space-y-3">
                          {suggestions.map((suggestion, index) => (
                            <motion.div
                              key={index}
                              initial={{ x: 20, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              transition={{ delay: index * 0.1 }}
                              className="p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-100 dark:border-amber-900/30 text-xs"
                            >
                              <p className="mb-2 text-gray-700 dark:text-gray-300 leading-relaxed">{suggestion}</p>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 text-xs w-full justify-start text-amber-700 hover:text-amber-800 hover:bg-amber-100 dark:text-amber-400 dark:hover:bg-amber-900/30 px-2"
                                onClick={() => applySuggestion(suggestion)}
                              >
                                <PenSquare className="h-3 w-3 mr-2" />
                                Apply Suggestion
                              </Button>
                            </motion.div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-gray-50/50 dark:bg-gray-900/50">
            <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-6 animate-pulse">
              <FileText className="h-10 w-10 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Select a Note</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
              Choose a note from the sidebar to start editing, or create a new one to capture your thoughts.
            </p>
            <Button onClick={createNewNote} size="lg" className="bg-amber-500 hover:bg-amber-600 text-white shadow-lg shadow-amber-500/20">
              <Plus className="h-5 w-5 mr-2" />
              Create New Note
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}