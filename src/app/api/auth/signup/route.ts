import { NextRequest, NextResponse } from "next/server";
import { signUp } from "@/lib/dal/authDal";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const email = String(formData.get('email'));
        const password = String(formData.get('password'));
        const confirmPassword = String(formData.get('confirmPassword'));
        const firstname = String(formData.get('firstname') || '');
        const lastname = String(formData.get('lastname') || '');

        if (!email || !password || !confirmPassword) {
            return NextResponse.json(
                { error: "All fields are required" },
                { status: 400 }
            );
        }

        if (password !== confirmPassword) {
            return NextResponse.json(
                { error: "Passwords do not match" },
                { status: 400 }
            );
        }

        // Construct the redirect URL using the request's origin
        const origin = req.headers.get('x-forwarded-host') || 
                       req.headers.get('host') || 
                       'localhost:3000';
        const protocol = origin.includes('localhost') ? 'http' : 'https';
        const redirectUrl = `${protocol}://${origin}/api/auth/callback?next=/onboarding`;

        const result = await signUp(email, password, firstname, lastname, redirectUrl);

        if (!result.success) {
            return NextResponse.json(
                { error: result.error || "Failed to create account" },
                { status: 400 }
            );
        }

        // Set cookies or tokens if needed
        // This depends on how you're handling authentication sessions
        
        return NextResponse.json({
            success: true,
            message: "Your account has been created! Please check your email to confirm your account.",
            user: {
                email: email,
                firstName: firstname,
                lastName: lastname
            },
            redirectUrl: "/confirm-email"
        });
    } catch (error) {
        console.error("Signup error:", error);
        return NextResponse.json(
            { error: "An unexpected error occurred" },
            { status: 500 }
        );
    }
}