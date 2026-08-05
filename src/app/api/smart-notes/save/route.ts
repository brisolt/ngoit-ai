import { NextRequest, NextResponse } from "next/server";
import { withAuth } from "@/lib/server-auth";
import { saveSmartNote, updateSmartNote, getSmartNoteById, SmartNote } from "@/lib/dal/smartNotesDal";
import { User } from "@supabase/supabase-js";
import { noteSchema } from "@/lib/validators";

type NoteResponse = { note: SmartNote };
type ErrorResponse = { error: string; details?: any };

// POST endpoint to create or update a note
export const POST = withAuth<NoteResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
  try {
    const body = await req.json();

    // Validate input using Zod
    const validationResult = noteSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid input", details: validationResult.error.format() },
        { status: 400 }
      );
    }

    const { id, title, content, tags } = validationResult.data;

    let note: SmartNote | null;

    if (id) {
      // Update existing note
      // First verify ownership
      const existingNote = await getSmartNoteById(id);

      if (!existingNote || existingNote.user_id !== user.id) {
        return NextResponse.json({ error: "Note not found or unauthorized" }, { status: 404 });
      }

      // Update the note
      note = await updateSmartNote(id, {
        title: title || existingNote.title,
        content: content || existingNote.content,
        tags: tags || existingNote.tags
      });
    } else {
      // Create new note
      note = await saveSmartNote(
        content || "",
        title || "Untitled Note",
        tags || []
      );
    }

    if (!note) {
      return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
    }

    return NextResponse.json({ note }, { status: 200 });
  } catch (error) {
    console.error("Error saving note:", error);
    return NextResponse.json({ error: "Failed to save note" }, { status: 500 });
  }
});