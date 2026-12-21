import { generateText } from "ai";
import prisma from "@/lib/prisma";
import {
  chunkTextByLines,
  parseMcqsDeterministically,
  parseOrSalvageQuestionsJson,
  type ParsedQuestion,
} from "@/lib/mcq-parser";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);

export interface ExtractResult {
  count: number;
  ocrUsed: boolean;
  parserUsed: string;
}

/**
 * Extracts raw text from PDF, DOCX, DOC, or image buffers entirely in memory
 * (using Tesseract.js OCR for images and scanned PDFs with minimal selectable text).
 */
export async function extractTextFromBuffer(
  dataBuffer: Buffer,
  ext: string
): Promise<{ extractedText: string; ocrUsed: boolean }> {
  const normalizedExt = ext.toLowerCase();
  let extractedText = "";
  let ocrUsed = false;

  if (IMAGE_EXTENSIONS.has(normalizedExt)) {
    const { ocrImageBuffer } = await import("@/lib/ocr");
    extractedText = await ocrImageBuffer(dataBuffer, "eng");
    ocrUsed = true;
  } else if (normalizedExt === ".docx") {
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer: dataBuffer });
    extractedText = result.value;
  } else if (normalizedExt === ".doc") {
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
    // Primary PDF extraction via unpdf (serverless-safe, no @napi-rs/canvas or worker path needed)
    const { extractText } = await import("unpdf");
    const pdfData = await extractText(new Uint8Array(dataBuffer), {
      mergePages: true,
    });
    extractedText = pdfData.text || "";

    // Hybrid OCR fallback ONLY for scanned PDFs with minimal selectable text
    if (extractedText.replace(/\s+/g, "").length < 80) {
      try {
        const { PDFParse } = await import("pdf-parse");
        const parser = new PDFParse(new Uint8Array(dataBuffer));
        const { ocrScannedPdf } = await import("@/lib/ocr");
        const ocrResult = await ocrScannedPdf(parser, 15, "eng");
        if (ocrResult.text.trim().length > extractedText.trim().length) {
          extractedText = ocrResult.text;
          ocrUsed = true;
        }
      } catch (ocrErr) {
        console.warn("Scanned PDF OCR fallback unavailable:", ocrErr);
      }
    }
  }

  return { extractedText, ocrUsed };
}

/**
 * Full extraction pipeline: buffer -> text (+ OCR fallback) -> deterministic/AI MCQ parser -> DB.
 */
export async function extractAndSaveQuestions(
  pdfDocumentId: string,
  dataBuffer: Buffer,
  ext: string
): Promise<ExtractResult> {
  await prisma.pdfDocument.update({
    where: { id: pdfDocumentId },
    data: { status: "PROCESSING" },
  });

  const { extractedText, ocrUsed } = await extractTextFromBuffer(dataBuffer, ext);

  if (!extractedText || !extractedText.trim()) {
    await prisma.pdfDocument.update({
      where: { id: pdfDocumentId },
      data: { status: "ERROR" },
    });
    throw new Error("No readable text found in the uploaded document.");
  }

  // Fast deterministic MCQ extraction first (zero truncation, instant)
  let questions: ParsedQuestion[] = parseMcqsDeterministically(extractedText);
  let parserUsed = "deterministic";

  // Chunked AI fallback ONLY when the deterministic parser finds fewer than 2 questions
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
      where: { id: pdfDocumentId },
      data: { status: "ERROR" },
    });
    throw new Error(
      "No multiple-choice questions could be detected in the uploaded document."
    );
  }

  // Replace any previously extracted rows for this document before saving
  await prisma.pdfExtractedQuestion.deleteMany({
    where: { pdfDocumentId },
  });

  const rows = questions.map((q, i) => {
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

    return {
      pdfDocumentId,
      questionNumber,
      rawText: questionText,
      parsedJson: JSON.stringify(normalized),
      confidence: adjustedConfidence,
      status: adjustedConfidence < 0.8 ? "UNVERIFIED" : "VERIFIED",
    };
  });

  await prisma.pdfExtractedQuestion.createMany({ data: rows });

  await prisma.pdfDocument.update({
    where: { id: pdfDocumentId },
    data: { status: "REVIEW_PENDING" },
  });

  return {
    count: rows.length,
    ocrUsed,
    parserUsed,
  };
}
