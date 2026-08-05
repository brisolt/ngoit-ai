import { NextResponse } from "next/server";
import { getUserProfile, updateUserProfile } from "@/lib/dal/userDal";

export async function GET() {
  try {
    const profile = await getUserProfile();
    
    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    
    return NextResponse.json(profile);
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return NextResponse.json(
      { error: "Failed to fetch user profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    
    // Update the user profile with the provided data
    const updatedProfile = await updateUserProfile({
      first_name: data.first_name,
      last_name: data.last_name,
      avatar_url: data.avatar_url
    });
    
    if (!updatedProfile) {
      return NextResponse.json(
        { error: "Failed to update profile" },
        { status: 500 }
      );
    }
    
    return NextResponse.json(updatedProfile);
  } catch (error) {
    console.error("Error updating user profile:", error);
    return NextResponse.json(
      { error: "Failed to update user profile" },
      { status: 500 }
    );
  }
} 