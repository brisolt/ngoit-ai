'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { GlassCard } from "@/components/ui/GlassCard"
import { ArrowLeft, FileText, Upload, Sparkles, Loader2, Info, Wand2 } from "lucide-react"
import Link from 'next/link'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

export default function CreateAIFlashcardsPage() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [deckName, setDeckName] = useState('')
  const [pastedNotes, setPastedNotes] = useState('')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [cardCount, setCardCount] = useState(10)
  const [aiInstructions, setAiInstructions] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wordCount, setWordCount] = useState(0)
  const WORD_LIMIT = 2000

  // Calculate word count when notes change
  useEffect(() => {
    const text = pastedNotes || ''
    const count = text.trim().split(/\s+/).filter(Boolean).length
    setWordCount(count)
  }, [pastedNotes])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setUploadedFile(e.target.files[0])
    }
  }

  const triggerFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!deckName) {
      setError('Please enter a name for your flashcard deck')
      return
    }

    if (!pastedNotes && !uploadedFile) {
      setError('Please provide some notes or upload a file')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('deckname', deckName)

      if (pastedNotes) {
        formData.append('pastedNotes', pastedNotes)
      }

      if (uploadedFile) {
        formData.append('notesFile', uploadedFile)
      }

      formData.append('numberOfCards', cardCount.toString())

      if (aiInstructions) {
        formData.append('aiInstructions', aiInstructions)
      }

      const response = await fetch('/api/flashcard-decks/ai-generate', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate flashcards')
      }

      router.push('/dashboard/flashcards')
    } catch (err) {
      console.error('Error generating flashcards:', err)
      setError(err instanceof Error ? err.message : 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="container px-4 py-8 max-w-4xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <Link href="/dashboard/flashcards">
          <Button variant="ghost" size="sm" className="flex items-center text-gray-400 hover:text-white hover:bg-white/10 mb-4 pl-0">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Flashcards
          </Button>
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
            <Wand2 className="h-6 w-6" />
          </div>
          <h1 className="text-3xl font-bold text-white">Create AI Flashcards</h1>
        </div>
        <p className="text-gray-400 max-w-2xl">
          Generate flashcards from your notes using AI. simply paste your text or upload a file, and we'll do the rest.
          <span className="font-medium text-amber-500/80 ml-1 block sm:inline sm:ml-2">
            (Limit: 2000 words per deck)
          </span>
        </p>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm"
        >
          {error}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <GlassCard className="p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-4">
              <div>
                <label htmlFor="deckName" className="block text-sm font-medium text-gray-300 mb-1.5">
                  Deck Name
                </label>
                <Input
                  id="deckName"
                  placeholder="Enter a name for your flashcard deck"
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  required
                  className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500/50 focus:ring-purple-500/20 h-12"
                />
              </div>

              <div>
                <div className="flex items-center mb-1.5">
                  <label htmlFor="pastedNotes" className="block text-sm font-medium text-gray-300">
                    Paste Your Notes
                  </label>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-4 w-4 ml-1.5 text-gray-500 hover:text-gray-300 transition-colors cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs bg-gray-900 border-gray-800 text-gray-300">
                        <p>Text is limited to 2000 words. The number of cards will be automatically adjusted based on your content length (approximately 1 card per 40 words).</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <div className="relative">
                  <Textarea
                    id="pastedNotes"
                    placeholder="Paste your notes or text content here..."
                    value={pastedNotes}
                    onChange={(e) => setPastedNotes(e.target.value)}
                    className="min-h-[200px] bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500/50 focus:ring-purple-500/20 resize-y"
                  />
                  <div className={cn(
                    "text-xs mt-2 text-right font-medium transition-colors",
                    wordCount > WORD_LIMIT ? 'text-red-400' : 'text-gray-500'
                  )}>
                    {wordCount} / {WORD_LIMIT} words
                    {wordCount > WORD_LIMIT && (
                      <span className="block text-red-400 mt-1">
                        Input exceeds the {WORD_LIMIT} word limit. Please reduce your text.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-white/10" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#0A0A0F] px-2 text-gray-500">Or upload a file</span>
                </div>
              </div>

              <div
                className={cn(
                  "border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer group",
                  uploadedFile
                    ? "border-purple-500/50 bg-purple-500/5"
                    : "border-white/10 hover:border-white/20 hover:bg-white/5"
                )}
                onClick={triggerFileInput}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept=".txt,.md"
                />
                <div className="flex flex-col items-center justify-center space-y-3">
                  <div className={cn(
                    "p-3 rounded-full transition-colors",
                    uploadedFile ? "bg-purple-500/20 text-purple-400" : "bg-white/5 text-gray-400 group-hover:text-white"
                  )}>
                    {uploadedFile ? <FileText className="h-6 w-6" /> : <Upload className="h-6 w-6" />}
                  </div>
                  <div className="text-sm font-medium text-gray-300">
                    {uploadedFile ? uploadedFile.name : 'Click to upload a text file'}
                  </div>
                  {!uploadedFile && (
                    <p className="text-xs text-gray-500">
                      Supports .txt and .md files
                    </p>
                  )}
                  {uploadedFile && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 mt-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerFileInput();
                      }}
                    >
                      Change File
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="cardCount" className="block text-sm font-medium text-gray-300 mb-1.5">
                    Number of Flashcards
                  </label>
                  <Input
                    id="cardCount"
                    type="number"
                    min={5}
                    max={50}
                    value={cardCount}
                    onChange={(e) => setCardCount(parseInt(e.target.value) || 10)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500/50 focus:ring-purple-500/20"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Requested number of flashcards (5-50).
                    {wordCount > 0 && (
                      <span className="ml-1 text-purple-400/80">Based on your text, we'll generate ~{Math.min(cardCount, Math.max(5, Math.floor(wordCount / 40)))} cards.</span>
                    )}
                  </p>
                </div>

                <div>
                  <label htmlFor="aiInstructions" className="block text-sm font-medium text-gray-300 mb-1.5">
                    AI Instructions (Optional)
                  </label>
                  <Input
                    id="aiInstructions"
                    placeholder="e.g. 'Focus on key definitions'"
                    value={aiInstructions}
                    onChange={(e) => setAiInstructions(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus:border-purple-500/50 focus:ring-purple-500/20"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">
                    Customize how the AI generates your flashcards
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white shadow-lg shadow-purple-500/25 border-0 h-12 text-lg font-medium"
                disabled={isLoading || wordCount > WORD_LIMIT || (wordCount === 0 && !uploadedFile)}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Generating Flashcards...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Flashcards
                  </>
                )}
              </Button>
            </div>
          </form>
        </GlassCard>
      </motion.div>
    </div>
  )
}