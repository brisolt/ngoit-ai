import { getSupabaseClient } from "./index";
import { getAuthenticatedUser } from "./index";

export interface Subscription {
  id: string;
  user_id: string;
  customer_id: string;
  subscription_id: string;
  plan_id: string;
  active: boolean;
  period_end: string;
  created_at: string;
  updated_at: string;
}

export interface Plan {
  id: string;
  name: string;
  description: string;
  max_tokens: number;
  price: number;
  features: string[];
}

export interface SubscriptionWithPlan extends Subscription {
  plan?: Plan;
}

export async function getActiveSubscription(): Promise<SubscriptionWithPlan | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Get the active subscription with plan details
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plans(*)")
    .eq("user_id", user.id)
    .eq("active", true)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // No active subscription found
      return null;
    }
    console.error("Error fetching subscription:", error);
    throw new Error("Failed to fetch subscription");
  }

  // Format the returned data to match the expected interface
  return {
    ...data,
    plan: data.plans || undefined
  };
}

export async function getSubscriptionHistory(): Promise<SubscriptionWithPlan[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Get all subscription history with plan details
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, plans(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching subscription history:", error);
    throw new Error("Failed to fetch subscription history");
  }

  // Format the returned data to match the expected interface
  return data.map(sub => ({
    ...sub,
    plan: sub.plans || undefined
  }));
}

export async function createSubscription(
  planId: string,
  customerId?: string,
  subscriptionId?: string,
  periodEnd?: string
): Promise<SubscriptionWithPlan> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Check if there's an active subscription
  const { data: activeSubscription } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .eq("active", true)
    .single();

  // If there is an active subscription, deactivate it
  if (activeSubscription) {
    await supabase
      .from("subscriptions")
      .update({ 
        active: false,
        updated_at: new Date().toISOString()
      })
      .eq("id", activeSubscription.id);
  }

  // Create the new subscription
  const { data, error } = await supabase
    .from("subscriptions")
    .insert({
      user_id: user.id,
      plan_id: planId,
      customer_id: customerId || null,
      subscription_id: subscriptionId || null,
      active: true,
      period_end: periodEnd || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select("*, plans(*)")
    .single();

  if (error) {
    console.error("Error creating subscription:", error);
    throw new Error("Failed to create subscription");
  }

  // Format the returned data to match the expected interface
  return {
    ...data,
    plan: data.plans || undefined
  };
}

export async function cancelSubscription(): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Get the free plan ID
  const { data: freePlan } = await supabase
    .from("plans")
    .select("id")
    .eq("name", "Free")
    .single();

  if (!freePlan) {
    throw new Error("Free plan not found");
  }

  // Get the active subscription
  const { data: activeSubscription } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("user_id", user.id)
    .eq("active", true)
    .single();

  if (!activeSubscription) {
    // No active subscription to cancel
    return false;
  }

  // Deactivate the current subscription
  const { error: updateError } = await supabase
    .from("subscriptions")
    .update({ 
      active: false,
      updated_at: new Date().toISOString()
    })
    .eq("id", activeSubscription.id);

  if (updateError) {
    console.error("Error deactivating subscription:", updateError);
    throw new Error("Failed to cancel subscription");
  }

  // Create a new free subscription
  const { error: createError } = await supabase
    .from("subscriptions")
    .insert({
      user_id: user.id,
      plan_id: freePlan.id,
      customer_id: null,
      subscription_id: null,
      active: true,
      period_end: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

  if (createError) {
    console.error("Error creating free subscription:", createError);
    throw new Error("Failed to create free subscription");
  }

  return true;
}

export async function updateSubscription(
  subscriptionId: string,
  updates: Partial<Subscription>
): Promise<SubscriptionWithPlan> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // Verify ownership of the subscription
  const { data: existingSubscription } = await supabase
    .from("subscriptions")
    .select("id")
    .eq("id", subscriptionId)
    .eq("user_id", user.id)
    .single();

  if (!existingSubscription) {
    throw new Error("Subscription not found or access denied");
  }

  // Update the subscription
  const { data, error } = await supabase
    .from("subscriptions")
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq("id", subscriptionId)
    .select("*, plans(*)")
    .single();

  if (error) {
    console.error("Error updating subscription:", error);
    throw new Error("Failed to update subscription");
  }

  // Format the returned data to match the expected interface
  return {
    ...data,
    plan: data.plans || undefined
  };
} 