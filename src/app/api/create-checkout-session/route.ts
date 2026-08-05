import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2025-03-31.basil" });

type CheckoutResponse = {
  url: string;
  sessionId: string;
};

type ErrorResponse = {
  error: string;
};

export const POST = withAuth<CheckoutResponse | ErrorResponse>(
  async (req: NextRequest, user: User) => {
    try {
      const body = await req.json();
      const { priceId, successUrl, cancelUrl, metadata = {} } = body;

      if (!priceId) {
        return NextResponse.json(
          { error: "Price ID is required" },
          { status: 400 }
        );
      }

      // Remove development console logs
      // Enhanced logging for production errors only
      const stripePriceId = priceId.startsWith('price_') 
        ? priceId 
        : `price_${priceId}`;

      // Create customer if it doesn't exist
      const customers = await stripe.customers.list({
        email: user.email,
        limit: 1
      });

      let customerId: string;
      
      if (customers?.data && customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        const customer = await stripe.customers.create({
          email: user.email,
          metadata: {
            user_id: user.id
          }
        });
        customerId = customer.id;
      }

      // Create Checkout Session with proper types
      const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'] as Stripe.Checkout.SessionCreateParams.PaymentMethodType[],
        billing_address_collection: 'auto',
        line_items: [
          {
            price: stripePriceId,
            quantity: 1,
          },
        ],
        mode: 'subscription',
        allow_promotion_codes: true,
        subscription_data: {
          metadata: {
            user_id: user.id,
            ...metadata
          }
        },
        success_url: successUrl || `${process.env.NEXT_PUBLIC_URL}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${process.env.NEXT_PUBLIC_URL}/subscribe?canceled=true`,
        metadata: {
          user_id: user.id,
          ...metadata
        }
      });

      return NextResponse.json({ 
        url: session.url!, 
        sessionId: session.id 
      }, { status: 200 });
      
    } catch (err) {
      // Log error but without exposing sensitive details
      console.error("Error creating checkout session", err instanceof Error ? err.message : "Unknown error");
      
      return NextResponse.json(
        { error: "Failed to create checkout session" },
        { status: 500 }
      );
    }
  }
);