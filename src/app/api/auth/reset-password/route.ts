import { NextRequest, NextResponse } from "next/server";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const email = formData.get("email");

        if (typeof email !== "string" || !email) {
            return NextResponse.json(
                { error: "A valid email is required." },
                { status: 400 }
            );
        }
        
        // Initialize Supabase client
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        
        // Set up redirect URL for the password reset flow
        const redirectUrl = `${req.nextUrl.origin}/reset-password`;
        
        // Send password reset email
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: redirectUrl
        });
        
        if (error) {
            console.error("Reset password error:", error);
            return NextResponse.json(
                { error: error.message },
                { status: 500 }
            );
        }

        return NextResponse.json(
            { message: "Password reset email sent." },
            { status: 200 }
        );
    } catch (error) {
        console.error("Unexpected error:", error);
        return NextResponse.json(
            { error: "An unexpected error occurred" },
            { status: 500 }
        );
    }
}
