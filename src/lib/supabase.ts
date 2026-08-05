/**
 * DEPRECATED: Do not use direct Supabase client in components.
 * Instead, use the data access layer (DAL) in src/lib/dal/
 * and make API calls to server-side routes.
 */

import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

// This export is kept for backward compatibility but should not be used in new code
export const supabase = createClientComponentClient();

// Log a warning when imported
console.warn(
  "Warning: Direct Supabase client import is deprecated. " +
  "Use the data access layer (DAL) and API routes instead."
);