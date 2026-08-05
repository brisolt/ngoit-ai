import { NextResponse } from "next/server";
import { getStudyStreak } from "@/lib/dal/retentionDal";

export async function GET() {
  try {
    const streak = await getStudyStreak();
    
    if (!streak) {
      // Return default streak data if none exists
      return NextResponse.json({ 
        streak: {
          streak_days: 0,
          last_study_date: new Date().toISOString().split('T')[0],
          day_log: {}
        }
      });
    }
    
    return NextResponse.json({ streak });
  } catch (error) {
    console.error("Error fetching study streak:", error);
    // Return default data on error
    return NextResponse.json({ 
      streak: {
        streak_days: 0,
        last_study_date: new Date().toISOString().split('T')[0],
        day_log: {}
      }
    });
  }
} 