import { getSupabaseClient, getAuthenticatedUser } from './index';

export interface UserProfile {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  tokens_used?: number;
  tokens_limit?: number;
  tokens_balance?: number;
  plan_name?: string;
}

export async function getUserProfile(): Promise<UserProfile | null> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // User metadata contains first_name and last_name
    const userData = user.user_metadata || {};
    
    // Get token information
    const { data: tokenData } = await supabase
      .from('user_tokens')
      .select('token_balance, tokens_used, daily_limit')
      .eq('user_id', user.id)
      .single();
    
    // Get user's active subscription and plan details
    const { data: subscriptionData } = await supabase
      .from('subscriptions')
      .select('*, plans(*)')
      .eq('user_id', user.id)
      .eq('active', true)
      .single();
    
    // Extract plan information
    const plan = subscriptionData?.plans;
    
    return {
      id: user.id,
      email: user.email || '',
      first_name: userData.first_name,
      last_name: userData.last_name,
      avatar_url: userData.avatar_url,
      tokens_used: tokenData?.tokens_used || 0,
      tokens_limit: tokenData?.daily_limit || 5000,
      tokens_balance: tokenData?.token_balance || 0,
      plan_name: plan?.name || 'Free',
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    return null;
  }
}

export async function updateUserProfile(profile: Partial<UserProfile>): Promise<UserProfile | null> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // Update user metadata instead of profiles table
    const { data, error } = await supabase.auth.updateUser({
      data: {
        first_name: profile.first_name,
        last_name: profile.last_name,
        avatar_url: profile.avatar_url,
      }
    });
    
    if (error) throw error;
    
    const userData = data.user.user_metadata || {};
    
    return {
      id: user.id,
      email: user.email || '',
      first_name: userData.first_name,
      last_name: userData.last_name,
      avatar_url: userData.avatar_url,
    };
  } catch (error) {
    console.error('Error updating user profile:', error);
    return null;
  }
}

/**
 * Update user email address
 * @param newEmail The new email address
 * @returns True if successful, false otherwise
 */
export async function updateUserEmail(newEmail: string): Promise<boolean> {
  try {
    const supabase = await getSupabaseClient();
    
    const { error } = await supabase.auth.updateUser({
      email: newEmail
    });
    
    if (error) throw error;
    
    return true;
  } catch (error) {
    console.error('Error updating user email:', error);
    return false;
  }
}

/**
 * Update user password
 * @param currentPassword Current password for verification
 * @param newPassword New password
 * @returns True if successful, false otherwise
 */
export async function updateUserPassword(currentPassword: string, newPassword: string): Promise<boolean> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // First verify the current password by trying to sign in
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: user.email || '',
      password: currentPassword
    });
    
    if (signInError) {
      throw new Error('Current password is incorrect');
    }
    
    // Update the password
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });
    
    if (error) throw error;
    
    return true;
  } catch (error) {
    console.error('Error updating user password:', error);
    throw error; // Rethrow to handle specific errors in the UI
  }
}

/**
 * Delete user account
 * @returns True if successful, false otherwise
 */
export async function deleteUserAccount(): Promise<boolean> {
  try {
    const supabase = await getSupabaseClient();
    
    // Delete the user's account
    // Note: This requires admin privileges in Supabase
    // For security, this should be handled through an API endpoint with proper authentication
    const { error } = await supabase.rpc('delete_user_account');
    
    if (error) throw error;
    
    // Sign out the user
    await supabase.auth.signOut();
    
    return true;
  } catch (error) {
    console.error('Error deleting user account:', error);
    return false;
  }
} 