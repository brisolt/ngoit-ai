import { NextResponse } from "next/server";
import { createCompleteQuiz, getUserQuizzes } from "@/lib/dal/quizDal";
import { getAuthenticatedUser, getSupabaseClient } from "@/lib/dal";

export async function POST(req: Request) {
  try {
    // Authenticate user
    await getAuthenticatedUser();

    // Get request data
    const data = await req.json();

    // Create quiz with questions and answers
    await createCompleteQuiz(data);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;

    if (err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    } else if (err.message === "Quiz Name Already Exists") {
      return NextResponse.json({ error: "Quiz Name Already Exists" }, { status: 402 });
    } else if (err.message.includes("Error Creating")) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }

    // Generic error
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Get all quizzes for the current user
    const quizzes = await getUserQuizzes();

    return NextResponse.json({ quizzes });
  } catch (error: unknown) {
    const err = error as Error;

    if (err.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ error: "Error fetching quizzes" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    // Authenticate user
    const user = await getAuthenticatedUser();

    // Get request data
    const data = await req.json();
    const { id, title, description } = data;

    if (!id) {
      return NextResponse.json({ error: "Quiz ID is required" }, { status: 400 });
    }

    const supabase = await getSupabaseClient();

    // Verify ownership
    const { data: quiz, error: quizError } = await supabase
      .from("quiz")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (quizError || !quiz) {
      return NextResponse.json({ error: "Quiz not found or access denied" }, { status: 404 });
    }

    // Update quiz
    const updateData: any = { updated_at: new Date().toISOString() };
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;

    const { error: updateError } = await supabase
      .from("quiz")
      .update(updateData)
      .eq("id", id);

    if (updateError) {
      throw new Error(updateError.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message || "Error updating quiz" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    // Authenticate user
    const user = await getAuthenticatedUser();

    // Get quiz ID from URL
    const url = new URL(req.url);
    const id = url.searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: "Quiz ID is required" }, { status: 400 });
    }

    const supabase = await getSupabaseClient();

    // Verify ownership
    const { data: quiz, error: quizError } = await supabase
      .from("quiz")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (quizError || !quiz) {
      return NextResponse.json({ error: "Quiz not found or access denied" }, { status: 404 });
    }

    // Delete quiz (cascade should handle questions/answers if configured, otherwise we might need manual deletion)
    // Assuming cascade delete is set up in DB
    const { error: deleteError } = await supabase
      .from("quiz")
      .delete()
      .eq("id", id);

    if (deleteError) {
      throw new Error(deleteError.message);
    }

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const err = error as Error;
    return NextResponse.json({ error: err.message || "Error deleting quiz" }, { status: 500 });
  }
}
