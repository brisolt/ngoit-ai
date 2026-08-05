import { NextResponse } from "next/server";
import { getActiveSubscription } from "@/lib/dal/subscriptionDal";

export async function GET() {
  try {
    const subscription = await getActiveSubscription();
    return NextResponse.json({ subscription });
  } catch (error) {
    const err = error as Error;
    if (err.message === "Unauthorized") {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    return NextResponse.json({ error: "Error fetching subscription" }, { status: 500 });
  }
} 