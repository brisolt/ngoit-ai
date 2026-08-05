import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2025-03-31.basil' });

export async function POST(req: NextRequest) {
    try {
        const { session_id } = await req.json();

        if (!session_id) {
            return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
        }

        const session = await stripe.checkout.sessions.retrieve(session_id);

        const subscriptionId = session.subscription as string;
        const customerId = session.customer as string;
        const userId = session.metadata?.user_id;

        if (!userId) {
            return NextResponse.json({ error: 'Missing user_id in metadata' }, { status: 400 });
        }

        // Update stripe metadata
        await stripe.customers.update(customerId, {
            metadata: { user_id: userId },
        });

        await stripe.subscriptions.update(subscriptionId, {
            metadata: { user_id: userId },
        });
        
        // Get subscription details from Stripe
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        
        // Connect to Supabase
        const cookieStore = await cookies();
        const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
        
        // Get product ID from subscription
        const planId = subscription.items.data[0].price.product as string;
        
        // Calculate the period end date from subscription
        const periodEnd = new Date((subscription as any).current_period_end * 1000).toISOString();
            
        // Check if this plan exists in the plans table
        const { data: existingPlan } = await supabase
            .from('plans')
            .select('id')
            .eq('stripe_product_id', planId)
            .single();
        
        if (!existingPlan) {
            console.warn(`Plan with Stripe product ID ${planId} not found. Using Stripe ID directly.`);
        }
        
        // Check if subscription record exists
        const { data: existingSub } = await supabase
            .from('subscriptions')
            .select()
            .eq('user_id', userId)
            .eq('subscription_id', subscriptionId);
        
        // The plan ID to use - either the mapped one from plans table, or the Stripe product ID directly
        const finalPlanId = existingPlan?.id || planId;
            
        if (existingSub && existingSub.length > 0) {
            // Update existing subscription
            await supabase
                .from('subscriptions')
                .update({
                    active: subscription.status === 'active',
                    period_end: periodEnd,
                    plan_id: finalPlanId,
                    customer_id: customerId,
                    updated_at: new Date().toISOString()
                })
                .eq('user_id', userId)
                .eq('subscription_id', subscriptionId);
        } else {
            // Mark any existing active subscriptions as inactive
            await supabase
                .from('subscriptions')
                .update({ 
                    active: false,
                    updated_at: new Date().toISOString()
                })
                .eq('user_id', userId)
                .eq('active', true);
            
            // Insert new subscription
            await supabase
                .from('subscriptions')
                .insert([
                    {
                        user_id: userId,
                        plan_id: finalPlanId,
                        customer_id: customerId,
                        subscription_id: subscriptionId,
                        active: subscription.status === 'active',
                        period_end: periodEnd,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    }
                ]);
        }

        return NextResponse.json({ message: 'Subscription processed successfully' });
    } catch (error: unknown) {
        console.error('Error processing subscription:', error);
        return NextResponse.json({ error: 'Stripe Error' }, { status: 500 });
    }
}
