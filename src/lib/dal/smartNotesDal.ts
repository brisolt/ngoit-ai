import { getSupabaseClient, getAuthenticatedUser } from './index';

export interface SmartNote {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  content: string;
  title: string;
  tags?: string[];
  ai_generated_tags?: string[];
  ai_suggestions?: string;
}

export async function saveSmartNote(content: string, title?: string, tags?: string[]): Promise<SmartNote | null> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    // Generate a title if not provided
    const noteTitle = title || `Note ${new Date().toLocaleString()}`;
    
    const { data, error } = await supabase
      .from('smart_notes')
      .insert({
        user_id: user.id,
        content: content,
        title: noteTitle,
        tags: tags || [],
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error saving smart note:', error);
    return null;
  }
}

export async function getSmartNotes(limit: number = 10): Promise<SmartNote[]> {
  try {
    // Get user and handle authentication properly
    const user = await getAuthenticatedUser();
    
    // Only proceed if we have a valid user
    if (!user || !user.id) {
      console.error('User not authenticated in getSmartNotes');
      return [];
    }
    
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase
      .from('smart_notes')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    
    return data || [];
  } catch (error) {
    console.error('Error fetching smart notes:', error);
    return [];
  }
}

export async function getSmartNoteById(noteId: string): Promise<SmartNote | null> {
  try {
    // Get user and handle authentication properly
    const user = await getAuthenticatedUser();
    
    // Only proceed if we have a valid user
    if (!user || !user.id) {
      console.error('User not authenticated in getSmartNoteById');
      return null;
    }
    
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase
      .from('smart_notes')
      .select('*')
      .eq('id', noteId)
      .eq('user_id', user.id)
      .single();
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error fetching smart note:', error);
    return null;
  }
}

export async function updateSmartNote(noteId: string, updates: Partial<SmartNote>): Promise<SmartNote | null> {
  try {
    // Get user and handle authentication properly
    const user = await getAuthenticatedUser();
    
    // Only proceed if we have a valid user
    if (!user || !user.id) {
      console.error('User not authenticated in updateSmartNote');
      return null;
    }
    
    const supabase = await getSupabaseClient();
    
    const updateData = {
      ...updates,
      updated_at: new Date().toISOString()
    };
    
    const { data, error } = await supabase
      .from('smart_notes')
      .update(updateData)
      .eq('id', noteId)
      .eq('user_id', user.id)
      .select()
      .single();
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error updating smart note:', error);
    return null;
  }
}

export async function deleteSmartNote(noteId: string): Promise<boolean> {
  try {
    // Get user and handle authentication properly
    const user = await getAuthenticatedUser();
    
    // Only proceed if we have a valid user
    if (!user || !user.id) {
      console.error('User not authenticated in deleteSmartNote');
      return false;
    }
    
    const supabase = await getSupabaseClient();
    
    const { error } = await supabase
      .from('smart_notes')
      .delete()
      .eq('id', noteId)
      .eq('user_id', user.id);
    
    if (error) throw error;
    
    return true;
  } catch (error) {
    console.error('Error deleting smart note:', error);
    return false;
  }
} 