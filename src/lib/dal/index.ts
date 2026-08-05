import { createClient } from "@supabase/supabase-js";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";

// Check if we're in a client side environment
const isClientSide = typeof window !== "undefined";

// Get the authenticated user
export async function getAuthenticatedUser() {
  const supabase = await getSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Not authenticated");
  }

  return user;
}

// Get a Supabase client - safely handles both client and server environments
export async function getSupabaseClient() {
  // Client-side usage
  if (isClientSide) {
    return createClientComponentClient();
  } 
  
  // Server-side: dynamically import to prevent client-side inclusion
  if (!isClientSide) {
    try {
      // Dynamic imports to avoid including server-only code in client bundles
      const { cookies } = await import("next/headers");
      const { createRouteHandlerClient } = await import("@supabase/auth-helpers-nextjs");
      
      try {
        // cookies() is not a promise in Next.js, it returns the cookie store directly
        const cookieStore = cookies();
        // Use the correct way to pass cookies to createRouteHandlerClient
        return createRouteHandlerClient({ cookies: () => cookieStore });
      } catch (e) {
        console.warn("Could not access cookies in this context, falling back to anonymous client", e);
      }
    } catch (e) {
      console.warn("Error importing server-only modules:", e);
    }
  }
  
  // Fallback for environments where cookies are not accessible
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// Export all DAL modules
export * from "./authDal";
export * from "./userDal";
export * from "./flashcardDal";
export * from "./quizDal";
export * from "./smartNotesDal";
export * from "./subscriptionDal";
export * from "./summarizerDal";
export * from "./imageStorageDal";
// DEPRECATED: AI Counselor feature is not fully implemented and has been temporarily disabled
export * from "./counselorDal"; 