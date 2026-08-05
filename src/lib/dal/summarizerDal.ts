import { getSupabaseClient, getAuthenticatedUser } from './index';

interface SummaryHistory {
  id: string;
  created_at: string;
  user_id: string;
  original_text: string;
  summary: string;
}

export async function createSummary(originalText: string, summary: string): Promise<SummaryHistory | null> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase
      .from('summary_history')
      .insert({
        user_id: user.id,
        original_text: originalText,
        summary: summary
      })
      .select()
      .single();
    
    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error creating summary record:', error);
    return null;
  }
}

export async function getSummaryHistory(limit: number = 10): Promise<SummaryHistory[]> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    const { data, error } = await supabase
      .from('summary_history')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    
    return data || [];
  } catch (error) {
    console.error('Error fetching summary history:', error);
    return [];
  }
}

export async function deleteSummary(summaryId: string): Promise<boolean> {
  try {
    const user = await getAuthenticatedUser();
    const supabase = await getSupabaseClient();
    
    const { error } = await supabase
      .from('summary_history')
      .delete()
      .eq('id', summaryId)
      .eq('user_id', user.id);
    
    if (error) throw error;
    
    return true;
  } catch (error) {
    console.error('Error deleting summary:', error);
    return false;
  }
} 