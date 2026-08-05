import { useState, useEffect } from 'react';

interface RetentionMetric {
  total_reviews: number;
  correct_reviews: number;
  retention_rate: number;
  last_calculated_at: string;
}

interface DeckRetention {
  deck_id: string;
  deck_name: string;
  total_cards: number;
  mastered_cards: number;
  retention_rate: number;
}

interface RetentionTrend {
  date: string;
  retention_rate: number;
  review_count: number;
}

interface StudyStreak {
  streak_days: number;
  last_study_date: string;
  day_log: Record<string, boolean>;
  max_streak: number;
}

export interface StudyMetrics {
  retentionRate: number;
  masteredCards: number;
  learningCards: number;
  totalCards: number;
  currentStreak: number;
  maxStreak: number;
  deckMetrics: DeckRetention[];
  trendData: RetentionTrend[];
  isLoading: boolean;
  error: string | null;
}

export default function useStudyMetrics() {
  const [metrics, setMetrics] = useState<StudyMetrics>({
    retentionRate: 0,
    masteredCards: 0,
    learningCards: 0,
    totalCards: 0,
    currentStreak: 0,
    maxStreak: 0,
    deckMetrics: [],
    trendData: [],
    isLoading: true,
    error: null
  });

  const fetchStudyMetrics = async () => {
    setMetrics(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      // Fetch overall retention metrics
      const retentionResponse = await fetch('/api/memory-retention');
      if (!retentionResponse.ok) {
        throw new Error('Failed to fetch memory retention metrics');
      }
      
      const retentionData = await retentionResponse.json();
      const overallMetrics: RetentionMetric = retentionData.metrics;
      
      // Fetch flashcard-specific metrics
      const flashcardResponse = await fetch('/api/flashcard-retention');
      if (!flashcardResponse.ok) {
        throw new Error('Failed to fetch flashcard retention stats');
      }
      
      const flashcardData = await flashcardResponse.json();
      
      // Fetch retention by deck
      const deckResponse = await fetch('/api/flashcard-retention?by_deck=true');
      if (!deckResponse.ok) {
        throw new Error('Failed to fetch deck retention stats');
      }
      
      const deckData = await deckResponse.json();
      
      // Fetch retention trends (last 30 days)
      const trendResponse = await fetch('/api/memory-retention?view=trend&days=30');
      if (!trendResponse.ok) {
        throw new Error('Failed to fetch retention trend data');
      }
      
      const trendData = await trendResponse.json();
      
      // Fetch study streak
      const streakResponse = await fetch('/api/study-streak');
      if (!streakResponse.ok) {
        throw new Error('Failed to fetch study streak data');
      }
      
      const streakData = await streakResponse.json();
      
      // Update state with all fetched data
      setMetrics({
        retentionRate: overallMetrics?.retention_rate || 0,
        masteredCards: flashcardData?.overall?.mastered_cards || 0,
        learningCards: flashcardData?.overall?.learning_cards || 0,
        totalCards: flashcardData?.overall?.total_cards || 0,
        currentStreak: streakData?.streak?.streak_days || 0,
        maxStreak: streakData?.streak?.max_streak || 0,
        deckMetrics: deckData?.by_deck || [],
        trendData: trendData?.trend || [],
        isLoading: false,
        error: null
      });
    } catch (error) {
      console.error("Error fetching study metrics:", error);
      setMetrics(prev => ({ 
        ...prev, 
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch study metrics'
      }));
    }
  };
  
  // Function to update streak when studying
  const updateStudyStreak = async () => {
    try {
      const response = await fetch('/api/study-streak', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ studied: true })
      });
      
      if (!response.ok) {
        throw new Error('Failed to update study streak');
      }
      
      const data = await response.json();
      
      // Update streak info in state
      setMetrics(prev => ({
        ...prev,
        currentStreak: data?.streak?.streak_days || prev.currentStreak,
        maxStreak: data?.streak?.max_streak || prev.maxStreak
      }));
      
      return data?.streak;
    } catch (error) {
      console.error("Error updating study streak:", error);
      return null;
    }
  };

  useEffect(() => {
    fetchStudyMetrics();
  }, []);

  return {
    metrics,
    fetchStudyMetrics,
    updateStudyStreak
  };
} 