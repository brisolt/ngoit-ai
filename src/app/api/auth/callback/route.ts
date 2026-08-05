import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForSession } from "@/lib/dal/authDal";
import { completeUserProfile } from "@/lib/dal/authDal";

export async function GET(req: NextRequest) {
    const searchParams = new URL(req.url).searchParams;
    const code = searchParams.get("code");
    const next = searchParams.get("next") || "/dashboard";

    if (!code) {
        return NextResponse.redirect(new URL("/login", req.url));
    }

    try {
        // Exchange the code for a session
        const authResult = await exchangeCodeForSession(code);

        if (!authResult.success || !authResult.user) {
            console.error("Failed to exchange code for session:", authResult.error);
            return NextResponse.redirect(
                new URL(`/login?error=${encodeURIComponent("Authentication failed")}`, req.url)
            );
        }

        // Get user details from the session
        const user = authResult.user;
        
        // Check if the user's email is confirmed
        if (!user.email_confirmed_at && !user.confirmed_at) {
            return NextResponse.redirect(
                new URL(`/confirm-email?email=${encodeURIComponent(user.email || "")}`, req.url)
            );
        }

        // Complete user profile by updating tables
        const firstName = user.user_metadata?.first_name || "";
        const lastName = user.user_metadata?.last_name || "";
        
        const profileCompleted = await completeUserProfile(
            user.id,
            user.email || "",
            firstName,
            lastName
        );

        if (!profileCompleted) {
            console.error("Failed to complete user profile");
            // Continue anyway since the user is authenticated
        }

        // Redirect to the next page
        return NextResponse.redirect(new URL(next, req.url));
    } catch (error) {
        console.error("Error in auth callback:", error);
        return NextResponse.redirect(
            new URL(`/login?error=${encodeURIComponent("Authentication error occurred")}`, req.url)
        );
    }
}