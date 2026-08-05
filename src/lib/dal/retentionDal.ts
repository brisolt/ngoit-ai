import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { getAuthenticatedUser } from "@/lib/dal";

export interface RetentionMetrics {
  user_id: string;
  total_reviews: number;
  correct_reviews: number;
  retention_rate: number; // percentage correct (0-100)
  last_calculated_at: string;
  created_at: string;
  updated_at: string;
}

export interface RetentionByDeck {
  deck_id: string;
  deck_name?: string;
  total_reviews: number;
  correct_reviews: number;
  retention_rate: number;
}

export interface RetentionTrend {
  date: string;
  retention_rate: number;
  review_count: number;
}

/**
 * Get the overall retention metrics for the current user
 */
export async function getRetentionMetrics(): Promise<RetentionMetrics | null> {
  try {
    const user = await getAuthenticatedUser();
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    // First try to get existing metrics
    const { data, error } = await supabase
      .from('memory_retention_metrics')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching retention metrics:', error);
      throw new Error('Failed to fetch retention metrics');
    }

    // If no metrics exist yet, calculate them from review history
    if (!data) {
      return calculateAndSaveRetentionMetrics(user.id);
    }

    // If metrics are older than a day, recalculate
    const lastCalculated = new Date(data.last_calculated_at);
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    if (lastCalculated < oneDayAgo) {
      return calculateAndSaveRetentionMetrics(user.id);
    }

    return data;
  } catch (error) {
    console.error('Error in getRetentionMetrics:', error);
    return null;
  }
}

/**
 * Calculate retention metrics by deck for the current user
 */
export async function getRetentionByDeck(): Promise<RetentionByDeck[]> {
  try {
    const user = await getAuthenticatedUser();
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    // Get all flashcard reviews grouped by deck
    const { data: reviewsByDeck, error } = await supabase
      .rpc('get_review_stats_by_deck', { user_id_param: user.id });

    if (error) {
      console.error('Error fetching deck retention metrics:', error);
      throw new Error('Failed to fetch deck retention metrics');
    }

    return reviewsByDeck || [];
  } catch (error) {
    console.error('Error in getRetentionByDeck:', error);
    return [];
  }
}

/**
 * Get retention trend data (retention rate over time)
 */
export async function getRetentionTrend(days: number = 30): Promise<RetentionTrend[]> {
  try {
    const user = await getAuthenticatedUser();
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    // Get retention trend data
    const { data, error } = await supabase
      .rpc('get_retention_trend', { 
        user_id_param: user.id,
        days_param: days
      });

    if (error) {
      console.error('Error fetching retention trend:', error);
      throw new Error('Failed to fetch retention trend');
    }

    return data || [];
  } catch (error) {
    console.error('Error in getRetentionTrend:', error);
    return [];
  }
}

/**
 * Calculate and save retention metrics for a user
 */
async function calculateAndSaveRetentionMetrics(userId: string): Promise<RetentionMetrics | null> {
  try {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get all flashcard reviews for the user
    const { data: reviews, error: reviewsError } = await supabase
      .from('flashcard_reviews')
      .select('is_correct')
      .eq('user_id', userId);

    if (reviewsError) {
      console.error('Error fetching flashcard reviews:', reviewsError);
      throw new Error('Failed to fetch review data');
    }

    // Calculate metrics
    const totalReviews = reviews?.length || 0;
    const correctReviews = reviews?.filter(r => r.is_correct).length || 0;
    const retentionRate = totalReviews > 0 ? (correctReviews / totalReviews) * 100 : 0;
    
    const metrics = {
      user_id: userId,
      total_reviews: totalReviews,
      correct_reviews: correctReviews,
      retention_rate: Math.round(retentionRate * 100) / 100, // Round to 2 decimal places
      last_calculated_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    // Check if we should update or insert
    const { data: existingMetrics } = await supabase
      .from('memory_retention_metrics')
      .select('id')
      .eq('user_id', userId)
      .single();
    
    if (existingMetrics) {
      // Update existing metrics
      const { data: updatedMetrics, error: updateError } = await supabase
        .from('memory_retention_metrics')
        .update({
          total_reviews: metrics.total_reviews,
          correct_reviews: metrics.correct_reviews,
          retention_rate: metrics.retention_rate,
          last_calculated_at: metrics.last_calculated_at,
          updated_at: metrics.updated_at
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating retention metrics:', updateError);
        throw new Error('Failed to update retention metrics');
      }

      return updatedMetrics;
    } else {
      // Insert new metrics
      const { data: newMetrics, error: insertError } = await supabase
        .from('memory_retention_metrics')
        .insert(metrics)
        .select()
        .single();

      if (insertError) {
        console.error('Error inserting retention metrics:', insertError);
        throw new Error('Failed to save retention metrics');
      }

      return newMetrics;
    }
  } catch (error) {
    console.error('Error in calculateAndSaveRetentionMetrics:', error);
    return null;
  }
}

/**
 * Get the current user's study streak
 */
export async function getStudyStreak() {
  try {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }
    
    const { data, error } = await supabase
      .from('study_streaks')
      .select('*')
      .eq('user_id', user.id)
      .single();
      
    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching study streak:', error);
      throw new Error('Failed to fetch study streak data');
    }
    
    return data || null;
  } catch (error) {
    console.error('Error in getStudyStreak:', error);
    return null;
  }
}

/**
 * Update the user's study streak based on flashcard study activity
 */
export async function updateStudyStreak(studied: boolean = true) {
  try {
    // Use the existing user/streak endpoint for streak updates
    const response = await fetch('/api/user/streak', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ studied })
    });
    
    if (!response.ok) {
      throw new Error('Failed to update study streak');
    }
    
    const data = await response.json();
    return data.streak;
  } catch (error) {
    console.error('Error in updateStudyStreak:', error);
    return null;
  }
} 