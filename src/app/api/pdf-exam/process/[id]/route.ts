import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";
import { PDFParse as pdfParse } from "pdf-parse";
import { generateText } from "ai";
import { z } from "zod";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const pdfDoc = await prisma.pdfDocument.findUnique({
      where: { id }
    });

    if (!pdfDoc || pdfDoc.userId !== session.user.id) {
      return NextResponse.json({ message: "Document not found" }, { status: 404 });
    }

    if (!process.env.OPENROUTER_API_KEY) {
      return NextResponse.json({ message: "OPENROUTER_API_KEY is not configured." }, { status: 500 });
    }

    // 1. Update status
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "PROCESSING" }
    });

    // 2. Read PDF file and extract text
    const fullPath = path.join(process.cwd(), "public", pdfDoc.filePath);
    const dataBuffer = await fs.readFile(fullPath);
    const parser = new pdfParse(new Uint8Array(dataBuffer));
    const pdfData = await parser.getText();
    const extractedText = pdfData.text;

    // 3. AI Extraction
    const { createOpenAI } = await import("@ai-sdk/openai");
    const openrouter = createOpenAI({
      baseURL: 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY,
    });

    const prompt = `
      You are an expert AI parser for Indian Banking Exams.
      I will provide you with the raw extracted text from a PDF question paper.
      Your job is to parse this text and extract all the multiple-choice questions into a strict JSON structure.
      
      You must respond ONLY with valid JSON. Do not include any markdown formatting like \`\`\`json or \`\`\`. Just raw JSON.
      
      The JSON must follow this exact structure:
      {
        "questions": [
          {
            "questionNumber": 1,
            "text": "Question text here",
            "options": [
              { "label": "A", "text": "Option 1" },
              { "label": "B", "text": "Option 2" }
            ],
            "correctAnswer": "A", // Or null
            "explanation": "Explanation here", // Or null
            "section": "Quantitative Aptitude",
            "topic": "Percentage",
            "difficulty": "EASY", // "EASY", "MODERATE", or "HARD"
            "confidence": 0.9 // 0.0 to 1.0
          }
        ]
      }

      RAW TEXT:
      ${extractedText.substring(0, 15000)}
    `;

    const { text } = await generateText({
      model: openrouter('inclusionai/ling-3.0-flash-vl'),
      prompt: prompt,
    });
    
    // Clean up potential markdown formatting that the model might sneak in
    const jsonString = text.trim().replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
    
    const object = JSON.parse(jsonString);

    // 4. Save Extracted Questions to DB
    for (const q of object.questions) {
      await prisma.pdfExtractedQuestion.create({
        data: {
          pdfDocumentId: id,
          questionNumber: q.questionNumber,
          rawText: q.text,
          parsedJson: JSON.stringify(q),
          confidence: q.confidence,
          status: q.confidence < 0.8 ? "UNVERIFIED" : "VERIFIED"
        }
      });
    }

    // 5. Update Status
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "REVIEW_PENDING" }
    });

    return NextResponse.json({ message: "Processed successfully", count: object.questions.length });

  } catch (error: any) {
    console.error("PDF Process error:", error);
    
    const { id } = await params;
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "ERROR" }
    });

    return NextResponse.json({ message: error.message || "Internal server error" }, { status: 500 });
  }
}
