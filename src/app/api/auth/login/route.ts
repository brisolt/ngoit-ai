import { NextRequest, NextResponse } from "next/server";
import { signInWithPassword } from "@/lib/dal/authDal";

export async function POST(req: NextRequest) {
    try {
        const formData = await req.formData();
        const email = String(formData.get('email'));
        const password = String(formData.get('password'));

        if (!email || !password) {
            return NextResponse.json(
                { error: "Email and password are required" },
                { status: 400 }
            );
        }

        const result = await signInWithPassword(email, password);

        if (!result.success) {
            // Check if error is related to email confirmation
            if (result.error?.toLowerCase().includes('email') && 
                (result.error?.toLowerCase().includes('confirm') || 
                 result.error?.toLowerCase().includes('verification'))) {
                return NextResponse.json(
                    { 
                        error: "Email not confirmed. Please check your inbox for the confirmation link.",
                        code: "email_not_confirmed",
                        email: email
                    },
                    { status: 401 }
                );
            }
            
            return NextResponse.json(
                { error: result.error || "Invalid login credentials" },
                { status: 401 }
            );
        }

        return NextResponse.json({
            success: true,
            user: result.user
        });
    } catch (error) {
        console.error("Login error:", error);
        return NextResponse.json(
            { error: "An unexpected error occurred" },
            { status: 500 }
        );
    }
}