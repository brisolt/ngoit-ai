import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedUserFromRequest } from '@/lib/server-auth';
import { getTokenUsageHistory } from '@/lib/tokens-utils';

export async function GET(req: NextRequest) {
  try {
    // Get authenticated user
    const user = await getAuthenticatedUserFromRequest();
    
    const history = await getTokenUsageHistory(user.id);
    
    return NextResponse.json({ history });
  } catch (error) {
    console.error('Error fetching token usage history:', error);
    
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