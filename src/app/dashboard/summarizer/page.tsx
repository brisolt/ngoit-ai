'use client'

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles, Copy, CheckCheck, Upload, X,
  BookText, AlertCircle, RefreshCw, HistoryIcon, ChevronDown, Download, Info
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import LoadingSpinner from "@/components/ui/LoadingSpinner";

interface SummarizeProps {
  demoMode?: boolean;
}

// Sample text examples
const EXAMPLE_TEXTS = [
  {
    title: "Climate Change",
    text: "Climate change is one of the most pressing issues of our time. The Intergovernmental Panel on Climate Change (IPCC) has reported that human activities have warmed the planet by about 1.0°C since pre-industrial times. This warming has led to more frequent and intense heat waves, droughts, and heavy rainfall events. Rising sea levels threaten coastal communities worldwide. The primary cause of climate change is the burning of fossil fuels, which releases greenhouse gases like carbon dioxide into the atmosphere. These gases trap heat and cause the Earth's temperature to rise. To address climate change, countries around the world have committed to reducing their greenhouse gas emissions through international agreements like the Paris Agreement. Solutions include transitioning to renewable energy sources, improving energy efficiency, and protecting and restoring forests. Individual actions, such as reducing meat consumption, using public transportation, and minimizing waste, can also help combat climate change."
  },
  {
    title: "Artificial Intelligence",
    text: "Artificial Intelligence (AI) is transforming numerous aspects of modern society. Machine learning algorithms power everything from product recommendations to autonomous vehicles. Natural language processing enables virtual assistants like Siri and Alexa to understand and respond to human speech. Computer vision allows systems to interpret and make decisions based on visual data. These technologies are revolutionizing industries such as healthcare, where AI helps diagnose diseases and develop new medications; finance, where algorithms detect fraud and manage investments; and transportation, where AI guides self-driving cars. Despite these benefits, AI raises important ethical concerns, including privacy issues, algorithmic bias, job displacement, and questions about accountability when AI systems make mistakes. As AI continues to advance, balancing innovation with responsible development and regulation remains a critical challenge."
  },
  {
    title: "Remote Work",
    text: "The COVID-19 pandemic accelerated the adoption of remote work across many industries, fundamentally changing how organizations operate. Companies that previously required employees to work on-site quickly implemented digital tools and virtual communication platforms to maintain business continuity. This shift demonstrated that many jobs could be performed effectively from home. Benefits of remote work include eliminated commute times, reduced office costs, access to global talent, and improved work-life balance for many employees. However, challenges have emerged, such as difficulty maintaining company culture, zoom fatigue, blurred boundaries between work and personal life, and concerns about productivity monitoring. Post-pandemic, many organizations are adopting hybrid models that combine remote and in-office work, allowing employees flexibility while preserving opportunities for in-person collaboration. This evolution in work arrangements is likely to have lasting impacts on urban planning, commercial real estate, and workforce management strategies."
  }
];

interface SummaryHistoryItem {
  id: string;
  date: Date;
  originalLength: number;
  summaryLength: number;
  summary: string;
  original: string;
}

const AISummarizer = ({
  onSummaryGenerated,
  setIsGenerating
}: {
  onSummaryGenerated: (summary: string, originalText: string) => void;
  setIsGenerating: (isGenerating: boolean) => void;
}) => {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
  };

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isLoading) {
      // Animate progress to simulate processing
      setProgress(0);
      timer = setInterval(() => {
        setProgress(prev => {
          const newProgress = prev + (1 + Math.random() * 3);
          return newProgress > 90 ? 90 : newProgress; // cap at 90% until actual completion
        });
      }, 300);
    } else if (progress > 0) {
      // Complete the progress bar when done
      setProgress(100);
      timer = setTimeout(() => setProgress(0), 1000);
    }

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isLoading, progress]);

  const handleSubmit = async () => {
    if (!text.trim()) {
      setError("Please enter text to summarize");
      return;
    }

    setIsLoading(true);
    setError(null);
    setIsGenerating(true);

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: text }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate summary');
      }

      const data = await response.json();
      onSummaryGenerated(data.summary, text);

      // Save to history in local storage
      saveToHistory(text, data.summary);
    } catch (err) {
      console.error('Error generating summary:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
      setIsGenerating(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];

    if (!file) return;

    // Check file size (limit to 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File size exceeds 5MB limit");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // Check file type
    if (file.type !== 'text/plain' &&
      file.type !== 'application/pdf' &&
      file.type !== 'text/markdown' &&
      !file.type.includes('text/')) {
      setUploadError("Only text files are supported");
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = (event) => {
      const content = event.target?.result as string;
      setText(content);
    };

    reader.onerror = () => {
      setUploadError("Failed to read file");
    };

    reader.readAsText(file);
  };

  const clearText = () => {
    setText('');
    setError(null);
    setUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const loadExample = (example: typeof EXAMPLE_TEXTS[0]) => {
    setText(example.text);
  };

  const saveToHistory = (originalText: string, summaryText: string) => {
    try {
      const history: SummaryHistoryItem[] = JSON.parse(localStorage.getItem('summary-history') || '[]');

      const newItem: SummaryHistoryItem = {
        id: Date.now().toString(),
        date: new Date(),
        originalLength: originalText.length,
        summaryLength: summaryText.length,
        summary: summaryText,
        original: originalText
      };

      // Limit history to last 10 items
      const updatedHistory = [newItem, ...history].slice(0, 10);
      localStorage.setItem('summary-history', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('Failed to save to history:', error);
    }
  };

  return (
    <Card className="border-[#E3D5CA] bg-white shadow-sm">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Text Input</h3>
              <p className="text-sm text-gray-500">Paste your text or upload a file to summarize</p>
            </div>

            <div className="flex items-center space-x-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="border-[#E3D5CA] text-[#D5BDAF]">
                    <BookText className="h-4 w-4 mr-1" />
                    Examples
                    <ChevronDown className="h-3 w-3 ml-1 opacity-70" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-0 border-[#E3D5CA]">
                  <div className="p-2 border-b border-[#E3D5CA]">
                    <p className="text-xs text-gray-500">Load sample text</p>
                  </div>
                  <div className="py-2">
                    {EXAMPLE_TEXTS.map((example, index) => (
                      <button
                        key={index}
                        className="w-full text-left px-3 py-2 text-sm hover:bg-[#F5EBE0]"
                        onClick={() => loadExample(example)}
                      >
                        {example.title}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearText}
                      className="border-[#E3D5CA] text-[#D5BDAF]"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Clear text</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          {uploadError && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-800 text-sm">{uploadError}</AlertDescription>
            </Alert>
          )}

          <Textarea
            placeholder="Paste your text here to summarize..."
            className="min-h-[200px] border-[#E3D5CA] focus-visible:ring-[#D5BDAF]"
            value={text}
            onChange={handleTextChange}
          />

          <div className="flex justify-between items-center">
            <div className="flex space-x-2">
              <Button
                variant="outline"
                className="border-[#E3D5CA] text-[#D5BDAF]"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Text
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept=".txt,.md,.pdf,text/*"
              />

              <div className="text-xs text-gray-500 flex items-center">
                <Info className="h-3 w-3 mr-1" />
                Max 5MB
              </div>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={isLoading || !text.trim()}
              className="bg-[#D5BDAF] hover:bg-[#D6CCC2] text-white"
            >
              {isLoading ? (
                <>
                  <LoadingSpinner size="sm" className="mr-2" />
                  Summarizing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Summarize
                </>
              )}
            </Button>
          </div>

          {progress > 0 && (
            <Progress value={progress} className="h-2 bg-[#F5EBE0]" />
          )}

          {error && (
            <Alert className="bg-red-50 border-red-200">
              <AlertCircle className="h-4 w-4 text-red-500" />
              <AlertDescription className="text-red-800 text-sm">{error}</AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const SummaryDisplay = ({
  summary,
  originalText,
  isGenerating
}: {
  summary: string;
  originalText: string;
  isGenerating: boolean;
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement("a");
    const file = new Blob([summary], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = "summary.txt";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (!summary && !isGenerating) {
    return null;
  }

  return (
    <Card className="border-[#E3D5CA] bg-white shadow-sm mt-6">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Summary</h3>
              <div className="flex items-center space-x-2">
                <Badge variant="outline" className="text-xs border-[#E3D5CA] bg-[#F5EBE0] text-[#D5BDAF]">
                  {originalText ? `${Math.round((summary.length / originalText.length) * 100)}% of original` : ''}
                </Badge>
                <p className="text-xs text-gray-500">
                  {summary ? `${summary.split(/\s+/).length} words` : ''}
                </p>
              </div>
            </div>

            {summary && (
              <div className="flex items-center space-x-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopy}
                        className="border-[#E3D5CA] text-[#D5BDAF]"
                      >
                        {copied ? <CheckCheck className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{copied ? 'Copied!' : 'Copy to clipboard'}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownload}
                        className="border-[#E3D5CA] text-[#D5BDAF]"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Download summary</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          </div>

          {isGenerating ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-3/4 bg-[#F5EBE0]" />
              <Skeleton className="h-4 w-full bg-[#F5EBE0]" />
              <Skeleton className="h-4 w-5/6 bg-[#F5EBE0]" />
              <Skeleton className="h-4 w-full bg-[#F5EBE0]" />
              <Skeleton className="h-4 w-2/3 bg-[#F5EBE0]" />
            </div>
          ) : (
            <div className="p-4 bg-[#F5EBE0] rounded-md">
              <p className="whitespace-pre-wrap text-gray-800">{summary}</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default function SummarizePage({ }: SummarizeProps) {
  const [summary, setSummary] = useState('');
  const [originalText, setOriginalText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [summaryHistory, setSummaryHistory] = useState<SummaryHistoryItem[]>([]);

  useEffect(() => {
    try {
      const savedHistory = localStorage.getItem('summary-history');
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        setSummaryHistory(parsed.map((item: SummaryHistoryItem) => ({
          ...item,
          date: new Date(item.date)
        })));
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }, []);

  const handleSummaryGenerated = (generatedSummary: string, original: string) => {
    setSummary(generatedSummary);
    setOriginalText(original);

    // Refresh history
    try {
      const savedHistory = localStorage.getItem('summary-history');
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        setSummaryHistory(parsed.map((item: SummaryHistoryItem) => ({
          ...item,
          date: new Date(item.date)
        })));
      }
    } catch (error) {
      console.error('Failed to refresh history:', error);
    }
  };

  const loadFromHistory = (item: SummaryHistoryItem) => {
    setSummary(item.summary);
    setOriginalText(item.original);
    setShowHistory(false);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="container mx-auto pt-4 px-4">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">AI Text Summarizer</h1>
          <p className="text-gray-600">Generate concise summaries of any text</p>
        </div>

        <Button
          variant="outline"
          onClick={() => setShowHistory(!showHistory)}
          className="border-[#E3D5CA] text-[#D5BDAF]"
        >
          <HistoryIcon className="h-4 w-4 mr-2" />
          History
        </Button>
      </div>

      {showHistory && summaryHistory.length > 0 && (
        <Card className="mb-6 border-[#E3D5CA] bg-white shadow-sm">
          <CardContent className="p-4">
            <h3 className="font-medium text-gray-900 mb-3">Recent Summaries</h3>
            <div className="space-y-2">
              {summaryHistory.map(item => (
                <button
                  key={item.id}
                  onClick={() => loadFromHistory(item)}
                  className="w-full text-left p-3 rounded-md hover:bg-[#F5EBE0] transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div className="truncate flex-1">
                      <p className="truncate font-medium text-gray-800">
                        {item.original.slice(0, 80)}...
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatDate(item.date)} • {Math.round((item.summaryLength / item.originalLength) * 100)}% of original
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6">
        <AISummarizer
          onSummaryGenerated={handleSummaryGenerated}
          setIsGenerating={setIsGenerating}
        />

        <SummaryDisplay
          summary={summary}
          originalText={originalText}
          isGenerating={isGenerating}
        />
      </div>
    </div>
  );
} 