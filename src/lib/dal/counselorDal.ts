import { getSupabaseClient } from "./index";
import { getAuthenticatedUser } from "./index";

export type CounselorDataType = 'note' | 'goal' | 'session' | 'application' | 'resource';

export interface CounselorData {
  id: string;
  user_id: string;
  data_type: CounselorDataType;
  title: string;
  content: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

// Fetch all counselor data for the user
export async function getAllCounselorData(limit?: number): Promise<CounselorData[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  let query = supabase
    .from("counselor_data")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Error fetching counselor data:", error);
    throw new Error("Failed to fetch counselor data");
  }

  return data;
}

// Fetch counselor data by type
export async function getCounselorDataByType(type: CounselorDataType): Promise<CounselorData[]> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("counselor_data")
    .select("*")
    .eq("user_id", user.id)
    .eq("data_type", type)
    .order("created_at", { ascending: false });

  if (error) {
    console.error(`Error fetching ${type} data:`, error);
    throw new Error(`Failed to fetch ${type} data`);
  }

  return data;
}

// Get a single counselor data entry by ID
export async function getCounselorDataById(id: string): Promise<CounselorData | null> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const { data, error } = await supabase
    .from("counselor_data")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      // Not found
      return null;
    }
    console.error("Error fetching counselor data by ID:", error);
    throw new Error("Failed to fetch counselor data");
  }

  return data;
}

// Create new counselor data
export async function createCounselorData(
  type: CounselorDataType,
  title: string,
  content: string,
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  const timestamp = new Date().toISOString();

  const { data, error } = await supabase
    .from("counselor_data")
    .insert({
      user_id: user.id,
      data_type: type,
      title,
      content,
      metadata: metadata || null,
      created_at: timestamp,
      updated_at: timestamp
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating counselor data:", error);
    throw new Error("Failed to create counselor data");
  }

  return data;
}

// Update existing counselor data
export async function updateCounselorData(
  id: string,
  updates: {
    title?: string;
    content?: string;
    metadata?: Record<string, unknown> | null;
  }
): Promise<CounselorData> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // First verify ownership
  const { data: existingData } = await supabase
    .from("counselor_data")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!existingData) {
    throw new Error("Counselor data not found or access denied");
  }

  // Prepare updates
  const updateData = {
    ...updates,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from("counselor_data")
    .update(updateData)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .single();

  if (error) {
    console.error("Error updating counselor data:", error);
    throw new Error("Failed to update counselor data");
  }

  return data;
}

// Delete counselor data
export async function deleteCounselorData(id: string): Promise<boolean> {
  const user = await getAuthenticatedUser();
  const supabase = await getSupabaseClient();

  // First verify ownership
  const { data: existingData } = await supabase
    .from("counselor_data")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (!existingData) {
    throw new Error("Counselor data not found or access denied");
  }

  const { error } = await supabase
    .from("counselor_data")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Error deleting counselor data:", error);
    throw new Error("Failed to delete counselor data");
  }

  return true;
}

// Helper functions for specific data types

// Notes
export async function getNotes(): Promise<CounselorData[]> {
  return getCounselorDataByType('note');
}

export async function createNote(
  title: string, 
  content: string, 
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  return createCounselorData('note', title, content, metadata);
}

// Goals
export async function getGoals(): Promise<CounselorData[]> {
  return getCounselorDataByType('goal');
}

export async function createGoal(
  title: string, 
  content: string, 
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  return createCounselorData('goal', title, content, metadata);
}

// Sessions
export async function getSessions(): Promise<CounselorData[]> {
  return getCounselorDataByType('session');
}

export async function createSession(
  title: string, 
  content: string, 
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  return createCounselorData('session', title, content, metadata);
}

// Applications
export async function getApplications(): Promise<CounselorData[]> {
  return getCounselorDataByType('application');
}

export async function createApplication(
  title: string, 
  content: string, 
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  return createCounselorData('application', title, content, metadata);
}

// Resources
export async function getResources(): Promise<CounselorData[]> {
  return getCounselorDataByType('resource');
}

export async function createResource(
  title: string, 
  content: string, 
  metadata?: Record<string, unknown>
): Promise<CounselorData> {
  return createCounselorData('resource', title, content, metadata);
} 