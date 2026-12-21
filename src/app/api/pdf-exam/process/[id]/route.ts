import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";
import { PDFParse as pdfParse } from "pdf-parse";
import { generateText } from "ai";
import { ocrImageBuffer, ocrScannedPdf } from "@/lib/ocr";
import {
  chunkTextByLines,
  parseMcqsDeterministically,
  parseOrSalvageQuestionsJson,
  type ParsedQuestion,
} from "@/lib/mcq-parser";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const pdfDoc = await prisma.pdfDocument.findUnique({
      where: { id },
    });

    if (!pdfDoc) {
      return NextResponse.json({ message: "Document not found" }, { status: 404 });
    }

    // 1. Update status
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "PROCESSING" },
    });

    // 2. Hybrid Text Extraction (PDF / DOCX / DOC / Images + Tesseract.js OCR fallback)
    const fullPath = path.join(process.cwd(), "public", pdfDoc.filePath);
    const dataBuffer = await fs.readFile(fullPath);
    const ext = path.extname(pdfDoc.filePath).toLowerCase();

    let extractedText = "";
    let ocrUsed = false;

    if (IMAGE_EXTENSIONS.has(ext)) {
      extractedText = await ocrImageBuffer(dataBuffer, "eng");
      ocrUsed = true;
    } else if (ext === ".docx") {
      const mammoth = await import("mammoth");
      const result = await mammoth.extractRawText({ buffer: dataBuffer });
      extractedText = result.value;
    } else if (ext === ".doc") {
      const isRtf = dataBuffer.subarray(0, 5).toString("ascii") === "{\\rtf";
      if (isRtf) {
        extractedText = dataBuffer
          .toString("utf8")
          .replace(/\\par[d]?/g, "\n")
          .replace(/\\tab/g, "\t")
          .replace(/\\'[0-9a-fA-F]{2}/g, " ")
          .replace(/\\[a-z]+-?\d* ?/g, "")
          .replace(/[{}]/g, "")
          .replace(/\n{3,}/g, "\n\n")
          .trim();
      } else {
        const WordExtractor = (await import("word-extractor")).default;
        const extractor = new WordExtractor();
        const doc = await extractor.extract(dataBuffer);
        extractedText = doc.getBody();
      }
    } else {
      const parser = new pdfParse(new Uint8Array(dataBuffer));
      const pdfData = await parser.getText();
      extractedText = pdfData.text || "";

      // Hybrid OCR fallback: if selectable text is missing/minimal, run Tesseract.js on rendered pages
      if (extractedText.replace(/\s+/g, "").length < 80) {
        const ocrResult = await ocrScannedPdf(parser, 15, "eng");
        if (ocrResult.text.trim().length > extractedText.trim().length) {
          extractedText = ocrResult.text;
          ocrUsed = true;
        }
      }
    }

    if (!extractedText || !extractedText.trim()) {
      await prisma.pdfDocument.update({
        where: { id },
        data: { status: "ERROR" },
      });
      return NextResponse.json(
        { message: "No readable text found in the uploaded document." },
        { status: 400 }
      );
    }

    // 3. Fast deterministic MCQ extraction first (zero truncation, handles 100+ questions instantly)
    let questions: ParsedQuestion[] = parseMcqsDeterministically(extractedText);
    let parserUsed = "deterministic";

    // 4. Chunked AI fallback ONLY when the deterministic parser finds fewer than 2 questions
    if (questions.length < 2 && process.env.OPENROUTER_API_KEY) {
      parserUsed = "ai-chunked";
      const { createOpenAI } = await import("@ai-sdk/openai");
      const openrouter = createOpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: process.env.OPENROUTER_API_KEY,
      });

      const candidateModels = [
        ...(process.env.OPENROUTER_MODEL ? [process.env.OPENROUTER_MODEL] : []),
        "inclusionai/ling-3.0-flash",
        "nvidia/nemotron-3.5-lightning:free",
        "google/gemini-2.5-flash-lite",
      ];

      // Process up to 5 chunks (~15,000 chars) so responses stay small and fast
      const chunks = chunkTextByLines(extractedText, 3000).slice(0, 5);
      const aiQuestions: ParsedQuestion[] = [];
      let lastModelError: unknown = null;

      for (const chunk of chunks) {
        const prompt = `Extract all multiple-choice questions from the text below.
Respond ONLY with valid raw JSON (no markdown, no code fences, no comments):
{"questions":[{"questionNumber":1,"text":"...","options":[{"label":"A","text":"..."},{"label":"B","text":"..."}],"correctAnswer":null,"explanation":null,"section":"General","topic":"General","difficulty":"MODERATE","confidence":0.85}]}

TEXT:
${chunk}`;

        let chunkParsed: ParsedQuestion[] = [];
        for (const modelId of candidateModels) {
          try {
            const result = await generateText({
              model: openrouter.chat(modelId),
              maxOutputTokens: 3000,
              prompt,
            });
            chunkParsed = parseOrSalvageQuestionsJson(result.text || "");
            if (chunkParsed.length > 0) break;
          } catch (err) {
            lastModelError = err;
            console.warn(`OpenRouter model ${modelId} failed on chunk:`, err);
          }
        }
        aiQuestions.push(...chunkParsed);
      }

      if (aiQuestions.length > 0) {
        questions = aiQuestions;
      } else if (questions.length === 0 && lastModelError) {
        throw lastModelError;
      }
    }

    if (questions.length === 0) {
      await prisma.pdfDocument.update({
        where: { id },
        data: { status: "ERROR" },
      });
      return NextResponse.json(
        {
          message:
            "No multiple-choice questions could be detected in the uploaded document.",
        },
        { status: 400 }
      );
    }

    // 5. Save Extracted Questions to DB
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const questionNumber =
        typeof q.questionNumber === "number" ? q.questionNumber : i + 1;
      const questionText = String(q.text || "").trim();
      const confidence =
        typeof q.confidence === "number" ? q.confidence : ocrUsed ? 0.75 : 0.85;
      const adjustedConfidence = ocrUsed ? Math.min(confidence, 0.82) : confidence;

      const normalized: ParsedQuestion = {
        questionNumber,
        text: questionText,
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: q.correctAnswer ?? null,
        explanation: q.explanation ?? null,
        section: q.section || "General",
        topic: q.topic || "General",
        difficulty:
          q.difficulty === "EASY" ||
          q.difficulty === "MODERATE" ||
          q.difficulty === "HARD"
            ? q.difficulty
            : "MODERATE",
        confidence: adjustedConfidence,
      };

      await prisma.pdfExtractedQuestion.create({
        data: {
          pdfDocumentId: id,
          questionNumber,
          rawText: questionText,
          parsedJson: JSON.stringify(normalized),
          confidence: adjustedConfidence,
          status: adjustedConfidence < 0.8 ? "UNVERIFIED" : "VERIFIED",
        },
      });
    }

    // 6. Update Status
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "REVIEW_PENDING" },
    });

    return NextResponse.json({
      message: "Processed successfully",
      count: questions.length,
      ocrUsed,
      parserUsed,
    });
  } catch (error: unknown) {
    console.error("PDF Process error:", error);

    await prisma.pdfDocument
      .update({
        where: { id },
        data: { status: "ERROR" },
      })
      .catch(() => {});

    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
