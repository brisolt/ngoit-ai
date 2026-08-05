import { z } from "zod";

export const noteSchema = z.object({
    id: z.string().uuid().optional(),
    title: z.string().min(1, "Title is required").optional(),
    content: z.string().optional(),
    tags: z.array(z.string()).optional(),
}).refine(data => data.title || data.content, {
    message: "Either title or content must be provided",
    path: ["title"],
});

export const noteIdSchema = z.string().uuid("Invalid Note ID");

export type NoteInput = z.infer<typeof noteSchema>;
