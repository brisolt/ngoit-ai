import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' });
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get('stripe-signature') as string;

  // Check if webhook secret is configured
  if (!endpointSecret) {
    console.error('Stripe webhook secret is not configured');
    return new NextResponse('Webhook secret missing', { status: 500 });
  }

  // Check if signature is present
  if (!signature) {
    console.error('Stripe signature missing from request');
    return new NextResponse('No signature provided', { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, endpointSecret);
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return new NextResponse(`Webhook Error: ${err instanceof Error ? err.message : 'Unknown error'}`, { status: 400 });
  }

  // Connect to Supabase with Service Role Key to bypass RLS
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  if (!supabaseServiceKey) {
    console.error('Supabase service role key is not configured');
    return new NextResponse('Service role key missing', { status: 500 });
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Handle the event
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata.user_id;

        if (!userId) {
          console.warn('No user_id found in subscription metadata');
          return new NextResponse('No user_id in metadata', { status: 400 });
        }

        // Get plan details
        const stripeProductId = subscription.items.data[0].price.product as string;
        const periodEnd = new Date((subscription as any).current_period_end * 1000).toISOString();

        // Check if this plan exists in the plans table
        const { data: existingPlan } = await supabase
          .from('plans')
          .select('id')
          .eq('stripe_product_id', stripeProductId)
          .single();

        const planId = existingPlan?.id || stripeProductId;

        // Check if subscription record exists
        const { data: existingSub } = await supabase
          .from('subscriptions')
          .select('id')
          .eq('user_id', userId)
          .eq('subscription_id', subscription.id)
          .single();

        if (existingSub) {
          // Update existing subscription
          await supabase
            .from('subscriptions')
            .update({
              active: subscription.status === 'active',
              period_end: periodEnd,
              plan_id: planId,
              customer_id: subscription.customer as string,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingSub.id);
        } else {
          // Deactivate any existing active subscriptions
          await supabase
            .from('subscriptions')
            .update({
              active: false,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', userId)
            .eq('active', true);

          // Create new subscription record
          await supabase
            .from('subscriptions')
            .insert({
              user_id: userId,
              plan_id: planId,
              customer_id: subscription.customer as string,
              subscription_id: subscription.id,
              active: subscription.status === 'active',
              period_end: periodEnd,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
        }

        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const userId = subscription.metadata.user_id;

        if (userId) {
          // Mark subscription as inactive
          await supabase
            .from('subscriptions')
            .update({
              active: false,
              updated_at: new Date().toISOString()
            })
            .eq('subscription_id', subscription.id)
            .eq('user_id', userId);

          // Get free plan
          const { data: freePlan } = await supabase
            .from('plans')
            .select('id')
            .eq('name', 'Free')
            .single();

          if (freePlan) {
            // Create a new free subscription
            await supabase
              .from('subscriptions')
              .insert({
                user_id: userId,
                plan_id: freePlan.id,
                customer_id: subscription.customer as string,
                subscription_id: null,
                active: true,
                period_end: null,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              });
          }
        }

        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        // Cast to unknown then to string as the Stripe types might be outdated
        const subscriptionId = (invoice as unknown as { subscription?: string })?.subscription;

        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata.user_id;

          if (userId) {
            // Update subscription period end date
            const periodEnd = new Date((subscription as any).current_period_end * 1000).toISOString();

            await supabase
              .from('subscriptions')
              .update({
                period_end: periodEnd,
                active: true,
                updated_at: new Date().toISOString()
              })
              .eq('subscription_id', subscriptionId)
              .eq('user_id', userId);
          }
        }

        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        // Cast to unknown then to string as the Stripe types might be outdated
        const subscriptionId = (invoice as unknown as { subscription?: string })?.subscription;

        if (subscriptionId) {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId);
          const userId = subscription.metadata.user_id;

          if (userId) {
            // Mark subscription as at risk
            await supabase
              .from('subscriptions')
              .update({
                active: false,
                payment_failed: true,
                updated_at: new Date().toISOString()
              })
              .eq('subscription_id', subscriptionId)
              .eq('user_id', userId);
          }
        }

        break;
      }

      default:
        // Don't expose event types in production logs
        console.log(`Unhandled webhook event type`);
    }

    return new NextResponse(JSON.stringify({ received: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    // Log the error without exposing sensitive details
    console.error('Error handling webhook:', error instanceof Error ? error.message : 'Unknown error');
    return new NextResponse(`Webhook Error`, { status: 500 });
  }
}