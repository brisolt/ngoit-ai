import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/server-auth";
import { getSmartNotes, getSmartNoteById, deleteSmartNote, SmartNote } from "@/lib/dal/smartNotesDal";
import { User } from "@supabase/supabase-js";
import { noteIdSchema } from "@/lib/validators";

type NotesResponse = { notes: SmartNote[] };
type NoteResponse = { note: SmartNote };
type ErrorResponse = { error: string; details?: any };
type SuccessResponse = { success: boolean };

// GET endpoint to fetch all notes or a specific note by ID
export const GET = withAuth<NotesResponse | NoteResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    // Check if we're fetching a specific note by ID
    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (id) {
      // Validate ID
      const validationResult = noteIdSchema.safeParse(id);
      if (!validationResult.success) {
        return NextResponse.json({ error: "Invalid Note ID" }, { status: 400 });
      }

      // Fetch specific note - the user ID is already passed via the getSmartNoteById function
      const note = await getSmartNoteById(id);

      if (!note || note.user_id !== user.id) {
        return NextResponse.json({ error: "Note not found" }, { status: 404 });
      }

      return NextResponse.json({ note }, { status: 200 });
    } else {
      // Fetch all notes for the user - note that the user ID is retrieved inside getSmartNotes
      // All we need to do is ensure the function has proper authentication
      const notes = await getSmartNotes();
      return NextResponse.json({ notes }, { status: 200 });
    }
  } catch (error) {
    console.error("Error fetching notes:", error);
    return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 });
  }
});

// DELETE endpoint to delete a note
export const DELETE = withAuth<SuccessResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: "Note ID is required" }, { status: 400 });
    }

    // Validate ID
    const validationResult = noteIdSchema.safeParse(id);
    if (!validationResult.success) {
      return NextResponse.json({ error: "Invalid Note ID" }, { status: 400 });
    }

    // Verify ownership before deleting
    const note = await getSmartNoteById(id);
    if (!note || note.user_id !== user.id) {
      return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
    }

    // Delete the note
    const success = await deleteSmartNote(id);

    if (!success) {
      return NextResponse.json({ error: "Failed to delete note" }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error("Error deleting note:", error);
    return NextResponse.json({ error: "Failed to delete note" }, { status: 500 });
  }
});