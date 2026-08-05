import { NextResponse } from "next/server";
import { getActiveSubscription } from "@/lib/dal/subscriptionDal";

export async function GET() {
  try {
    const subscription = await getActiveSubscription();
    
    if (!subscription) {
      return NextResponse.json({ 
        subscription: {
          plan: { name: "Free" },
          active: true
        }
      });
    }
    
    return NextResponse.json({ 
      subscription: {
        id: subscription.id,
        active: subscription.active,
        period_end: subscription.period_end,
        plan: subscription.plan || { name: "Free" }
      } 
    });
  } catch (error) {
    console.error("Error fetching subscription:", error);
    return NextResponse.json(
      { 
        error: "Failed to fetch subscription",
        subscription: {
          plan: { name: "Free" },
          active: true
        }
      },
      { status: 200 } // Return 200 with default data instead of error
    );
  }
} 