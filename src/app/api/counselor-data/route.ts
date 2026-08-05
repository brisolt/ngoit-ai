import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";
import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";

interface CounselorDataItem {
  id: string;
  user_id: string;
  data_type: string;
  title: string;
  content: string;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

type CounselorDataResponse = { data: CounselorDataItem } | { items: CounselorDataItem[] };
type ErrorResponse = { error: string };

// GET endpoint to fetch counselor data by type or ID
export const GET = withAuth<CounselorDataResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    const type = url.searchParams.get('type');
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });

    if (id) {
      // Get a specific data item by ID
      const { data, error } = await supabase
        .from("counselor_data")
        .select("*")
        .eq("id", id)
        .eq("user_id", user.id)
        .single();
      
      if (error) {
        return NextResponse.json({ error: 'Counselor data item not found' }, { status: 404 });
      }
      
      return NextResponse.json({ data }, { status: 200 });
    } else if (type) {
      // Get all data of a specific type
      const { data, error } = await supabase
        .from("counselor_data")
        .select("*")
        .eq("data_type", type)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (error) {
        console.error("Error fetching counselor data:", error);
        return NextResponse.json({ error: 'Failed to fetch counselor data' }, { status: 500 });
      }
      
      return NextResponse.json({ items: data }, { status: 200 });
    } else {
      // Get all counselor data for the user (with optional limit)
      const limit = url.searchParams.get('limit');
      let query = supabase
        .from("counselor_data")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      
      if (limit) {
        query = query.limit(parseInt(limit));
      }
      
      const { data, error } = await query;
      
      if (error) {
        console.error("Error fetching counselor data:", error);
        return NextResponse.json({ error: 'Failed to fetch counselor data' }, { status: 500 });
      }
      
      return NextResponse.json({ items: data }, { status: 200 });
    }
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// POST endpoint to create new counselor data
export const POST = withAuth<CounselorDataResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();
    const { data_type, title, content, metadata } = body;
    
    if (!data_type || !title || !content) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    
    // Validate data type
    const validTypes = ['note', 'goal', 'session', 'application', 'resource'];
    if (!validTypes.includes(data_type)) {
      return NextResponse.json({ error: 'Invalid data type' }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    const currentTime = new Date().toISOString();
    
    const { data, error } = await supabase
      .from("counselor_data")
      .insert({
        user_id: user.id,
        data_type,
        title,
        content,
        metadata: metadata || null,
        created_at: currentTime,
        updated_at: currentTime
      })
      .select()
      .single();
    
    if (error) {
      console.error("Error creating counselor data:", error);
      return NextResponse.json({ error: 'Failed to create counselor data' }, { status: 500 });
    }
    
    return NextResponse.json({ data }, { status: 201 });
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// PUT endpoint to update counselor data
export const PUT = withAuth<CounselorDataResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();
    const { id, title, content, metadata } = body;
    
    if (!id) {
      return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Verify ownership
    const { data: existingData, error: checkError } = await supabase
      .from("counselor_data")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    
    if (checkError || !existingData) {
      return NextResponse.json({ error: 'Data not found or access denied' }, { status: 404 });
    }
    
    // Update record
    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (title) updates.title = title;
    if (content) updates.content = content;
    if (metadata !== undefined) updates.metadata = metadata;
    
    const { data, error } = await supabase
      .from("counselor_data")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    
    if (error) {
      console.error("Error updating counselor data:", error);
      return NextResponse.json({ error: 'Failed to update counselor data' }, { status: 500 });
    }
    
    return NextResponse.json({ data }, { status: 200 });
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
});

// DELETE endpoint to remove counselor data
export const DELETE = withAuth<{ success: boolean } | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json({ error: 'Missing ID' }, { status: 400 });
    }
    
    const cookieStore = await cookies();
    const supabase = createRouteHandlerClient({ cookies: () => cookieStore });
    
    // Verify ownership
    const { data: existingData, error: checkError } = await supabase
      .from("counselor_data")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();
    
    if (checkError || !existingData) {
      return NextResponse.json({ error: 'Data not found or access denied' }, { status: 404 });
    }
    
    // Delete record
    const { error } = await supabase
      .from("counselor_data")
      .delete()
      .eq("id", id);
    
    if (error) {
      console.error("Error deleting counselor data:", error);
      return NextResponse.json({ error: 'Failed to delete counselor data' }, { status: 500 });
    }
    
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error processing request:", error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}); 