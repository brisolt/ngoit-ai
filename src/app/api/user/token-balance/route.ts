import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { getAuthenticatedUserFromRequest } from '@/lib/server-auth';
import { getUserTokenBalance } from '@/lib/tokens-utils';

export async function GET(req: NextRequest) {
  try {
    // Get authenticated user
    const user = await getAuthenticatedUserFromRequest();
    
    // Create Supabase client to get user subscription info
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Get user details including subscription tier and next token reset
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('subscription_tier, next_token_reset, timezone')
      .eq('id', user.id)
      .single();
    
    if (userError) {
      console.error('Error fetching user data:', userError);
      return NextResponse.json(
        { error: 'Failed to fetch user data' },
        { status: 500 }
      );
    }
    
    const balance = await getUserTokenBalance(user.id);
    
    if (!balance) {
      return NextResponse.json(
        { error: 'Failed to fetch token balance' },
        { status: 500 }
      );
    }
    
    // Format next reset time
    const nextReset = userData.next_token_reset ? new Date(userData.next_token_reset) : null;
    const now = new Date();
    
    // Calculate hours until reset
    const hoursUntilReset = nextReset ? 
      Math.max(0, Math.ceil((nextReset.getTime() - now.getTime()) / (1000 * 60 * 60))) : 
      24;
    
    return NextResponse.json({
      balance: balance.token_balance,
      used: balance.tokens_used,
      lastRefill: balance.last_refill_date,
      subscriptionTier: userData.subscription_tier,
      nextReset: userData.next_token_reset,
      timezone: userData.timezone,
      hoursUntilReset: hoursUntilReset,
      dailyLimit: balance.daily_limit
    });
  } catch (error) {
    console.error('Error fetching token balance:', error);
    
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    return NextResponse.json(
      { error: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}; 