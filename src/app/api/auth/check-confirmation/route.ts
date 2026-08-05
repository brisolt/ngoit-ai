import { NextRequest, NextResponse } from "next/server";
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

export async function GET(req: NextRequest) {
  try {
    const email = req.nextUrl.searchParams.get('email');
    
    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }
    
    // Create server client
    const supabase = createServerComponentClient({ cookies });
    
    // Get current session
    const { data: { session } } = await supabase.auth.getSession();
    
    // We can only check confirmation for the currently logged in user
    if (session?.user?.email === email) {
      const isConfirmed = !!(session.user.email_confirmed_at || session.user.confirmed_at);
      
      return NextResponse.json({
        email,
        confirmed: isConfirmed
      });
    }
    
    // Otherwise return not confirmed
    return NextResponse.json({
      email,
      confirmed: false
    });
    
  } catch (error) {
    console.error("Error checking email confirmation:", error);
    return NextResponse.json(
      { error: "Failed to check email confirmation" },
      { status: 500 }
    );
  }
} 