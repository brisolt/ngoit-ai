import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function GET(req: NextRequest) {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');

    if (!code) {
        return NextResponse.redirect(new URL('/login', url.origin));
    }

    try {
        // Initialize Supabase directly in the route handler
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

        // Exchange code for session directly
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
            console.error('Invalid code or failed to exchange for session:', error.message);
            return NextResponse.redirect(new URL('/login?error=invalid-code', url.origin));
        }

        return NextResponse.redirect(new URL(`/reset-password?code=${code}`, url.origin));
    } catch (error) {
        console.error('Error exchanging code for session:', error);
        return NextResponse.redirect(new URL('/login?error=server-error', url.origin));
    }
}

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const password = String(formData.get('password'));

        if (!password || password.length < 6) {
            return NextResponse.json({ 
                error: 'Password must be at least 6 characters long' 
            }, { status: 400 });
        }

        // Initialize Supabase directly in the route handler
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

        // Update password directly
        const { error } = await supabase.auth.updateUser({
            password: password
        });

        if (error) {
            console.error('Failed to update password:', error.message);
            return NextResponse.json({ 
                error: error.message || 'Failed to update password' 
            }, { status: 500 });
        }

        return NextResponse.json({
            success: true,
            message: 'Password updated successfully'
        });
    } catch (error) {
        console.error('Error updating password:', error);
        return NextResponse.json({
            error: 'An unexpected error occurred'
        }, { status: 500 });
    }
}