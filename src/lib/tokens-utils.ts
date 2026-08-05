import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export interface TokenBalance {
  id: string;
  user_id: string;
  token_balance: number;
  tokens_used: number;
  last_refill_date: string;
  created_at: string;
  updated_at: string;
  daily_limit: number;
}

export interface TokenUsageLog {
  id: string;
  user_id: string;
  feature_type: string;
  tokens_used: number;
  status: 'completed' | 'failed' | 'refunded';
  metadata: Record<string, any>;
  created_at: string;
}

/**
 * Estimate token usage for a given feature based on input length
 */
export function estimateTokenUsage(
  featureType: 'summarize' | 'flashcards' | 'quiz' | string,
  inputLength: number,
  additionalParams: Record<string, any> = {}
): number {
  // Rough estimation based on 1 token ≈ 4 characters (for English text)
  const inputTokens = Math.ceil(inputLength * 0.25);
  let outputTokens = 0;
  
  switch (featureType) {
    case 'summarize':
      // Estimate output tokens based on input length (approx 30% of input)
      outputTokens = Math.ceil(inputLength * 0.3 * 0.25);
      break;
    
    case 'flashcards':
      // Each flashcard is roughly 150 tokens
      const numCards = additionalParams.numCards || 5;
      outputTokens = numCards * 150;
      break;
    
    case 'quiz':
      // Each question is roughly 200 tokens
      const numQuestions = additionalParams.numQuestions || 5;
      outputTokens = numQuestions * 200;
      break;
    
    default:
      // Default fallback for unknown feature types
      outputTokens = Math.ceil(inputLength * 0.25);
  }
  
  // Add a safety buffer (20%)
  const totalEstimatedTokens = Math.ceil((inputTokens + outputTokens) * 1.2);
  
  return totalEstimatedTokens;
}

/**
 * Get a user's current token balance
 */
export async function getUserTokenBalance(userId: string): Promise<TokenBalance | null> {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  // Check and potentially refill tokens first
  await supabase.rpc('check_and_refill_tokens', { p_user_id: userId });
  
  const { data, error } = await supabase
    .from('user_tokens')
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error) {
    console.error('Error fetching token balance:', error);
    return null;
  }
  
  return data;
}

/**
 * Check if a user has sufficient tokens for an operation
 */
export async function hasSufficientTokens(
  userId: string,
  requiredTokens: number
): Promise<boolean> {
  const tokenBalance = await getUserTokenBalance(userId);
  
  if (!tokenBalance) {
    return false;
  }
  
  return tokenBalance.token_balance >= requiredTokens;
}

/**
 * Log token usage for a feature and deduct tokens from user balance
 */
export async function logTokenUsage(
  userId: string,
  featureType: string,
  tokensUsed: number,
  status: 'completed' | 'failed' | 'refunded' = 'completed',
  metadata: Record<string, any> = {}
): Promise<string | null> {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  const { data, error } = await supabase.rpc('log_token_usage', {
    p_user_id: userId,
    p_feature_type: featureType,
    p_tokens_used: tokensUsed,
    p_status: status,
    p_metadata: metadata
  });
  
  if (error) {
    console.error('Error logging token usage:', error);
    return null;
  }
  
  return data;
}

/**
 * Get token usage history for a user
 */
export async function getTokenUsageHistory(userId: string): Promise<TokenUsageLog[]> {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  const { data, error } = await supabase
    .from('token_usage_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error) {
    console.error('Error fetching token usage history:', error);
    return [];
  }
  
  return data || [];
}

/**
 * Refund tokens for a specific usage log
 */
export async function refundTokens(logId: string): Promise<number> {
  const cookieStore = await cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
  
  const { data, error } = await supabase.rpc('refund_tokens', {
    p_log_id: logId
  });
  
  if (error) {
    console.error('Error refunding tokens:', error);
    return 0;
  }
  
  return data || 0;
} 