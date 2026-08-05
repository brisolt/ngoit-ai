import { NextRequest, NextResponse } from "next/server";
import { InferenceClient } from "@huggingface/inference";
import { createSummary } from "@/lib/dal/summarizerDal";
import { withAuth } from "@/lib/server-auth";
import { User } from "@supabase/supabase-js";

const HF_API_TOKEN = process.env.HF_API_TOKEN;
const DEFAULT_MODEL = "facebook/bart-large-cnn";
const FALLBACK_MODEL = "sshleifer/distilbart-cnn-12-6";

type SummaryResponse = { summary: string };
type ErrorResponse = { error: string };

export const POST = withAuth<SummaryResponse | ErrorResponse>(async (req: NextRequest, user: User) => {
    try {
        // Parse request
        const body = await req.json();
        const { text } = body;
        
        if (!text || typeof text !== 'string' || text.trim().length === 0) {
            return NextResponse.json({ error: 'No valid text provided.' }, { status: 400 });
        }

        // Truncate text if it's too long (token limit considerations)
        const truncatedText = text.length > 8000 ? text.substring(0, 8000) + "..." : text;
        
        // Activity logging
        console.log(`User ${user.id} requested summarization of ${text.length} characters of text`);
        
        let summary = "";
        
        // Check if we have a Hugging Face API token
        if (!HF_API_TOKEN) {
            // Fallback to a simple summary generation if no API access
            console.warn('No HF_API_TOKEN provided, using fallback summarization');
            summary = generateSimpleSummary(truncatedText);
        } else {
            try {
                // Initialize the Hugging Face Inference client
                const client = new InferenceClient(HF_API_TOKEN);
                
                // Try using the default summarization model
                try {
                    summary = await summarizeWithHuggingFace(client, DEFAULT_MODEL, truncatedText);
                } catch (primaryError) {
                    console.error('Error with primary summarization model:', primaryError);
                    
                    // Try the fallback model
                    try {
                        summary = await summarizeWithHuggingFace(client, FALLBACK_MODEL, truncatedText);
                    } catch (fallbackError) {
                        console.error('Error with fallback summarization model:', fallbackError);
                        
                        // If both models fail, try a chat completion as last resort
                        try {
                            summary = await summarizeWithChatCompletion(client, truncatedText);
                        } catch (chatError) {
                            console.error('Error with chat completion fallback:', chatError);
                            summary = generateSimpleSummary(truncatedText);
                        }
                    }
                }
            } catch (apiError) {
                console.error('All Hugging Face API methods failed:', apiError);
                summary = generateSimpleSummary(truncatedText);
            }
        }
        
        // Save summary in database
        await createSummary(text, summary);
        
        // Log success
        console.log(`Successfully generated summary for user ${user.id}`);
        
        // Return the summary
        return NextResponse.json({ summary }, { status: 200 });
    } catch (error) {
        console.error('Unhandled error in summarize endpoint:', error);
        return NextResponse.json({ error: 'Failed to generate summary.' }, { status: 500 });
    }
});

async function summarizeWithHuggingFace(
    client: InferenceClient, 
    model: string, 
    text: string
): Promise<string> {
    // Use the native summarization endpoint
    const response = await client.summarization({
        model,
        inputs: text,
        parameters: {
            max_length: 250,
            min_length: 50,
            do_sample: false
        }
    });
    
    return response.summary_text.trim();
}

async function summarizeWithChatCompletion(
    client: InferenceClient, 
    text: string
): Promise<string> {
    // Use chat completion as a fallback
    const prompt = `Summarize the following text in a concise manner:

${text}

Summary:`;

    const response = await client.chatCompletion({
        model: "mistralai/Mistral-7B-Instruct-v0.3",
        messages: [
            {
                role: "user",
                content: prompt
            }
        ],
        max_tokens: 250,
        temperature: 0.1
    });

    if (!response?.choices?.[0]?.message?.content) {
        throw new Error("Invalid chat completion response");
    }
    
    return response.choices[0].message.content.trim();
}

function generateSimpleSummary(text: string): string {
    // Extract the first few sentences as a simple summary when everything else fails
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const importantSentences = sentences.slice(0, Math.min(3, sentences.length));
    
    let simpleSummary = importantSentences.join(". ");
    if (simpleSummary.length > 0 && !simpleSummary.endsWith(".")) {
        simpleSummary += ".";
    }
    
    return (
        simpleSummary + 
        " (Note: This is an automated excerpt due to summarization service unavailability.)"
    );
}