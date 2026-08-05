/**
 * Server-side authentication utilities for API routes
 */
import { cookies } from "next/headers";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { NextRequest, NextResponse } from "next/server";
import { User } from "@supabase/supabase-js";

/**
 * Get the authenticated user from the request
 * Returns the user object or throws an error if not authenticated
 */
export async function getAuthenticatedUserFromRequest(): Promise<User> {
  try {
    const cookieStore = cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user) {
      throw new Error("Unauthorized");
    }
    
    return user;
  } catch (error) {
    console.error("Error getting authenticated user:", error);
    throw new Error("Unauthorized");
  }
}

/**
 * Verify ownership of a resource by comparing the user ID with the resource's user ID
 * Returns true if the user owns the resource, false otherwise
 */
export function verifyResourceOwnership(userId: string, resourceUserId: string): boolean {
  return userId === resourceUserId;
}

/**
 * Higher-order function to wrap API route handlers with authentication
 * @param handler The API route handler function
 * @returns A wrapped handler that checks authentication before executing
 */
export function withAuth<T>(
  handler: (req: NextRequest, user: User) => Promise<NextResponse<T>>
): (req: NextRequest) => Promise<NextResponse<T | { error: string }>> {
  return async (req: NextRequest): Promise<NextResponse<T | { error: string }>> => {
    try {
      // Get authenticated user
      const user = await getAuthenticatedUserFromRequest();
      
      // Call the handler with the user
      return await handler(req, user);
    } catch (error) {
      console.error("Authentication error:", error);
      
      // Return 401 Unauthorized if authentication fails
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ) as NextResponse<{ error: string }>;
    }
  };
}

/**
 * Extract query parameters from the request URL
 */
export function getQueryParams(req: NextRequest): Record<string, string> {
  const url = new URL(req.url);
  const params: Record<string, string> = {};
  
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });
  
  return params;
} 