import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-03-31.basil" });

export async function POST(req: Request) {
  const cookieStore = cookies();
  const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { paymentIntentId } = await req.json();

    if (!paymentIntentId) {
      return NextResponse.json({ error: "Payment intent ID is required" }, { status: 400 });
    }

    // Retrieve the payment intent to verify it's valid and completed
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (paymentIntent.status !== 'succeeded') {
      return NextResponse.json({ error: "Payment has not been completed" }, { status: 400 });
    }

    // Verify that this payment belongs to the authenticated user
    if (paymentIntent.metadata.userId !== user.id) {
      return NextResponse.json({ error: "Payment doesn't belong to this user" }, { status: 403 });
    }

    // Determine the plan from the metadata
    const priceId = paymentIntent.metadata.priceId;
    const billingInterval = paymentIntent.metadata.billingInterval || 'monthly';

    let planType = 'free';
    if (priceId.includes('price_1RHokE')) {
      planType = 'pro';
    } else if (priceId.includes('price_1RHojh')) {
      planType = 'premium';
    }

    // Calculate subscription end date based on billing interval
    const now = new Date();
    const endDate = new Date(now);
    if (billingInterval === 'monthly') {
      endDate.setMonth(now.getMonth() + 1);
    } else if (billingInterval === 'annually') {
      endDate.setFullYear(now.getFullYear() + 1);
    }

    // Update user's subscription in the database
    const { error } = await supabase
      .from('subscriptions')
      .upsert({
        user_id: user.id,
        plan_type: planType,
        billing_interval: billingInterval,
        payment_id: paymentIntentId,
        start_date: now.toISOString(),
        end_date: endDate.toISOString(),
        is_active: true
      });

    if (error) {
      console.error("Database error:", error);
      return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true,
      subscription: {
        planType,
        billingInterval,
        startDate: now.toISOString(),
        endDate: endDate.toISOString()
      }
    });
  } catch (error: unknown) {
    console.error("Error updating subscription:", error);
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ error: "An unknown error occurred" }, { status: 500 });
  }
} 