import { getSupabaseClient } from './index';
import { User, Session } from '@supabase/supabase-js';

interface AuthResponse {
  success: boolean;
  error?: string;
  user?: User | null;
  session?: Session | null;
}

export async function signInWithPassword(
  email: string, 
  password: string
): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }
    
    return {
      success: true,
      user: data.user,
      session: data.session
    };
  } catch (error) {
    console.error('Error signing in:', error);
    return {
      success: false,
      error: 'An unexpected error occurred during sign in'
    };
  }
}

export async function signUp(
  email: string, 
  password: string,
  firstName?: string,
  lastName?: string,
  redirectUrl?: string
): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    // Sign up the user with first and last name in user metadata
    // Using emailRedirectTo to send users back to the app after confirmation
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: firstName || '',
          last_name: lastName || '',
          theme: 'light',
          email_notifications: false,
          push_notifications: false,
          reminder_frequency: 'weekly',
          two_factor_enabled: false,
          allow_analytics: true
        },
        // Use the provided redirectUrl or default to the callback URL
        emailRedirectTo: redirectUrl || `${process.env.NEXT_PUBLIC_URL || 'http://localhost:3000'}/api/auth/callback?next=/onboarding`
      }
    });
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }

    // No need to update tables now - we'll do that after email confirmation
    // Just return the success response
    return {
      success: true,
      user: data.user,
      session: data.session
    };
  } catch (error) {
    console.error('Error signing up:', error);
    return {
      success: false,
      error: 'An unexpected error occurred during sign up'
    };
  }
}

// New function to complete user profile after email confirmation
export async function completeUserProfile(
  userId: string,
  email: string,
  firstName: string,
  lastName: string
): Promise<boolean> {
  try {
    const supabase = await getSupabaseClient();
    
    // 1. Update public.users table with proper foreign keys
    const { error: usersError } = await supabase
      .from('users')
      .upsert({
        id: userId,
        email: email,
        firstname: firstName || '',
        lastname: lastName || '',
        CustID: null, // Will be updated when they subscribe
      });
      
    if (usersError) {
      console.error('Error updating public users table:', usersError);
      return false;
    }
    
    // 2. Insert into user_settings table
    const { error: settingsError } = await supabase
      .from('user_settings')
      .upsert({
        id: userId,
        email: email,
        first_name: firstName || '',
        last_name: lastName || '',
        theme: 'light',
        email_notifications: false,
        push_notifications: false,
        reminder_frequency: 'weekly',
        two_factor_enabled: false,
        allow_analytics: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      
    if (settingsError) {
      console.error('Error creating user settings:', settingsError);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error completing user profile:', error);
    return false;
  }
}

export async function signOut(): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    const { error } = await supabase.auth.signOut();
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }
    
    return {
      success: true
    };
  } catch (error) {
    console.error('Error signing out:', error);
    return {
      success: false,
      error: 'An unexpected error occurred during sign out'
    };
  }
}

export async function resetPassword(email: string, redirectUrl: string): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    // Add code parameter to ensure proper routing
    const formattedRedirectUrl = redirectUrl.includes('?') 
      ? `${redirectUrl}&type=recovery` 
      : `${redirectUrl}?type=recovery`;
      
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: formattedRedirectUrl
    });
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }
    
    return {
      success: true
    };
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return {
      success: false,
      error: 'An unexpected error occurred when sending the password reset email'
    };
  }
}

export async function updatePassword(password: string): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase.auth.updateUser({
      password
    });
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }
    
    return {
      success: true,
      user: data.user
    };
  } catch (error) {
    console.error('Error updating password:', error);
    return {
      success: false,
      error: 'An unexpected error occurred when updating password'
    };
  }
}

export async function exchangeCodeForSession(code: string): Promise<AuthResponse> {
  try {
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    
    if (error) {
      return {
        success: false,
        error: error.message
      };
    }
    
    return {
      success: true,
      session: data.session,
      user: data.user
    };
  } catch (error) {
    console.error('Error exchanging code for session:', error);
    return {
      success: false,
      error: 'An unexpected error occurred when processing the authentication code'
    };
  }
}

export async function checkEmailConfirmation(email: string): Promise<boolean> {
  try {
    const supabase = await getSupabaseClient();
    
    // Unfortunately, we can't directly check by email in the client API
    // So we'll check the current session instead
    const { data: sessionData } = await supabase.auth.getSession();
    
    if (!sessionData?.session?.user) {
      // No session, so email is not confirmed
      return false;
    }
    
    const user = sessionData.session.user;
    
    // If this is the user's email and it's confirmed, return true
    if (user.email === email) {
      return !!(user.email_confirmed_at || user.confirmed_at);
    }
    
    // Otherwise, we can't determine the confirmation status
    return false;
  } catch (error) {
    console.error('Error checking email confirmation:', error);
    return false;
  }
} 