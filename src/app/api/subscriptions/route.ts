import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

interface Subscription {
  id: string;
  user_id: string;
  customer_id: string;
  subscription_id: string;
  plan_id: string;
  active: boolean;
  period_end: string;
  created_at: string;
  updated_at: string;
  is_history?: boolean;
}

interface Plan {
  id: string;
  name: string;
  description: string;
  max_tokens: number;
  price: number;
  features: string[];
}

type SubscriptionResponse = { 
  subscription: Subscription & { plan?: Plan } 
} | { 
  subscriptions: Array<Subscription & { plan?: Plan }> 
} | {
  history: Subscription[]
};

type ErrorResponse = { error: string };

// GET endpoint to fetch subscription
export const GET = withAuth<SubscriptionResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const includeHistory = url.searchParams.get('history') === 'true';
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    if (includeHistory) {
      // Fetch subscription history
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*, plans(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error("Error fetching subscription history:", error);
        return NextResponse.json({ error: "Failed to fetch subscription history" }, { status: 500 });
      }
      
      return NextResponse.json({ history: data || [] });
    } else {
      // Fetch active subscription
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*, plans(*)')
        .eq('user_id', user.id)
        .eq('active', true)
        .single();
        
      if (error) {
        if (error.code === 'PGRST116') {
          // No active subscription found
          return NextResponse.json({ subscription: null });
        }
        
        console.error("Error fetching subscription:", error);
        return NextResponse.json({ error: "Failed to fetch subscription" }, { status: 500 });
      }
      
      // Process subscription data to include plan information
      const subscription = data ? {
        ...data,
        plan: data.plans || undefined
      } : null;
      
      return NextResponse.json({ subscription });
    }
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});

// POST endpoint to upgrade, downgrade, or change subscription
export const POST = withAuth<SubscriptionResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();
    const { plan_id } = body;
    
    if (!plan_id) {
      return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Verify plan exists
    const { data: plan, error: planError } = await supabase
      .from('plans')
      .select('*')
      .eq('id', plan_id)
      .single();
      
    if (planError || !plan) {
      return NextResponse.json({ error: "Invalid plan ID" }, { status: 400 });
    }
    
    // Check if user has an active subscription
    const { data: activeSubscription } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('active', true)
      .single();
    
    if (activeSubscription) {
      // If this is a free plan change (e.g., downgrading to free), deactivate existing subscription
      if (plan.name.toLowerCase().includes('free')) {
        // Mark existing subscription as inactive
        await supabase
          .from('subscriptions')
          .update({ 
            active: false,
            updated_at: new Date().toISOString()
          })
          .eq('id', activeSubscription.id);
          
        // Create a new free subscription
        const { data: newSubscription, error: createError } = await supabase
          .from('subscriptions')
          .insert({
            user_id: user.id,
            plan_id: plan_id,
            customer_id: activeSubscription.customer_id || null,
            subscription_id: null,
            active: true,
            period_end: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single();
          
        if (createError) {
          console.error("Error creating free subscription:", createError);
          return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 });
        }
        
        return NextResponse.json({ 
          subscription: {
            ...newSubscription,
            plan
          }
        });
      } else {
        // For paid plan changes, redirect to checkout
        return NextResponse.json({ 
          redirect: true,
          checkoutUrl: `/api/create-checkout-session`,
          plan_id: plan_id
        });
      }
    } else {
      // No active subscription, create one directly if it's free
      if (plan.name.toLowerCase().includes('free')) {
        const { data: newSubscription, error: createError } = await supabase
          .from('subscriptions')
          .insert({
            user_id: user.id,
            plan_id: plan_id,
            customer_id: null,
            subscription_id: null,
            active: true,
            period_end: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select()
          .single();
          
        if (createError) {
          console.error("Error creating free subscription:", createError);
          return NextResponse.json({ error: "Failed to create subscription" }, { status: 500 });
        }
        
        return NextResponse.json({ 
          subscription: {
            ...newSubscription,
            plan
          }
        });
      } else {
        // For paid plans, redirect to checkout
        return NextResponse.json({ 
          redirect: true,
          checkoutUrl: `/api/create-checkout-session`,
          plan_id: plan_id
        });
      }
    }
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
});

// DELETE endpoint to cancel subscription
export const DELETE = withAuth<{ success: boolean } | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Check if user has an active subscription
    const { data: activeSubscription, error: subError } = await supabase
      .from('subscriptions')
      .select('*, plans(*)')
      .eq('user_id', user.id)
      .eq('active', true)
      .single();
      
    if (subError) {
      if (subError.code === 'PGRST116') {
        return NextResponse.json({ error: "No active subscription found" }, { status: 404 });
      }
      
      console.error("Error fetching subscription:", subError);
      return NextResponse.json({ error: "Failed to fetch subscription" }, { status: 500 });
    }
    
    // If it's a paid subscription, redirect to stripe for cancellation
    if (activeSubscription.subscription_id && 
        activeSubscription.plans && 
        !activeSubscription.plans.name.toLowerCase().includes('free')) {
      return NextResponse.json({ 
        redirect: true,
        stripeCustomerPortal: true
      });
    }
    
    // If it's a free subscription, just deactivate it
    const { error: updateError } = await supabase
      .from('subscriptions')
      .update({ 
        active: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', activeSubscription.id);
      
    if (updateError) {
      console.error("Error cancelling subscription:", updateError);
      return NextResponse.json({ error: "Failed to cancel subscription" }, { status: 500 });
    }
    
    // Create a new free subscription
    await supabase
      .from('subscriptions')
      .insert({
        user_id: user.id,
        plan_id: 'free', // Assuming 'free' is the ID of the free plan
        customer_id: null,
        subscription_id: null,
        active: true,
        period_end: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
  }
}); 