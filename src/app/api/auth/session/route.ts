import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/dal";

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    
    return NextResponse.json({ user });
  } catch (error) {
    console.error("Authentication error:", error);
    return NextResponse.json(
      { error: "Not authenticated" },
      { status: 401 }
    );
  }
}