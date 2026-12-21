import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { generateObject } from "ai";
import { z } from "zod";

// NOTE: Ensure you have OPENAI_API_KEY in your .env file
// import { openai } from "@ai-sdk/openai"; 
// Using edge runtime is usually better for AI streaming, but we are doing a background database insert, so Node runtime is fine.

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { examStageId, subject, topic, count } = await req.json();

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json(
        { message: "OPENROUTER_API_KEY is not configured in the environment." },
        { status: 500 }
      );
    }

    const { createOpenAI } = await import("@ai-sdk/openai");
    
    // Create custom OpenRouter provider
    const openrouter = createOpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    const prompt = `
      You are an expert examiner for Indian Banking exams (like IBPS PO, SBI Clerk).
      Generate exactly ${count} multiple choice questions for the subject "${subject}" on the topic "${topic}".
      
      Requirements:
      1. Difficulty should be appropriate for standard banking Prelims.
      2. The text must be clear, grammatically correct, and logically sound.
      3. For Quant/Reasoning, ensure calculations and logic are 100% correct.
      4. Provide exactly 4 options per question.
      5. Exactly 1 option must be correct.
      6. Provide a short explanation for the correct answer.
    `;

    const { object } = await generateObject({
      model: openrouter('inclusionai/ling-3.0-flash-vl:free', {
        // Some models might not support strict structured output perfectly, but we'll enforce schema
      }),
      schema: z.object({
        questions: z.array(z.object({
          text: z.string().describe("The question text"),
          difficulty: z.enum(["EASY", "MODERATE", "HARD"]),
          options: z.array(z.object({
            text: z.string().describe("The option text"),
            isCorrect: z.boolean().describe("Whether this option is the correct answer")
          })).length(4),
          explanation: z.string().describe("Explanation for the correct answer")
        })).length(Number(count))
      }),
      prompt: prompt,
    });

    const generatedQuestions = [];

    // Save to database
    for (const q of object.questions) {
      const dbQ = await prisma.question.create({
        data: {
          examStageId: examStageId,
          subject: subject,
          topic: topic,
          difficulty: q.difficulty,
          text: q.text,
          explanation: q.explanation,
          status: "VALIDATED", // Directly marking as validated for this MVP
          options: {
            create: q.options
          },
          generatedBy: {
            create: {
              promptUsed: prompt,
              aiModel: "inclusionai/ling-3.0-flash-vl:free",
              rawOutput: JSON.stringify(q)
            }
          }
        }
      });
      generatedQuestions.push(dbQ);
    }

    return NextResponse.json({ 
      message: "Generated successfully", 
      questions: generatedQuestions 
    });

  } catch (error: any) {
    console.error("AI Generation error:", error);
    return NextResponse.json({ message: error.message || "Internal server error" }, { status: 500 });
  }
}
