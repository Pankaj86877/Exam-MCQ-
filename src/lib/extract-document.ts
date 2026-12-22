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

interface PdfTextItem {
  str: string;
  transform: number[];
  width?: number;
}

/**
 * Reconstructs text from a PDF page preserving true reading order for two-column papers:
 * full-width header lines -> left column top-to-bottom -> right column top-to-bottom -> footer lines.
 */
function itemsToOrderedPageText(rawItems: PdfTextItem[], pageWidth: number): string {
  const items = rawItems
    .filter((item) => item && typeof item.str === "string" && item.str.trim().length > 0)
    .map((item) => ({
      str: item.str,
      x: item.transform[4] ?? 0,
      y: item.transform[5] ?? 0,
      w: item.width ?? 0,
    }));

  if (items.length === 0) return "";

  const groupIntoLines = (list: typeof items): string[] => {
    const sorted = [...list].sort((a, b) => {
      if (Math.abs(b.y - a.y) > 3.5) return b.y - a.y; // top to bottom
      return a.x - b.x; // left to right
    });
    const lines: Array<{ y: number; parts: typeof items }> = [];
    for (const item of sorted) {
      const last = lines[lines.length - 1];
      if (!last || Math.abs(last.y - item.y) > 3.5) {
        lines.push({ y: item.y, parts: [item] });
      } else {
        last.parts.push(item);
      }
    }
    return lines
      .map((line) => {
        const ordered = line.parts.sort((a, b) => a.x - b.x);
        let out = "";
        let prevEnd = -1;
        for (const p of ordered) {
          if (prevEnd !== -1 && !out.endsWith(" ") && !p.str.startsWith(" ")) {
            const gap = p.x - prevEnd;
            if (gap > 16) {
              out += "   "; // preserve wide column gutters for downstream inline split
            } else if (gap > 1.5) {
              out += " ";
            }
          }
          out += p.str;
          prevEnd = p.x + p.w;
        }
        return out.trim();
      })
      .filter(Boolean);
  };

  // Detect two-column split X dynamically (handles asymmetric columns between 40% and 60% width)
  const rawLinesByY = new Map<number, typeof items>();
  for (const item of items) {
    const band = Math.round(item.y / 6);
    const arr = rawLinesByY.get(band) || [];
    arr.push(item);
    rawLinesByY.set(band, arr);
  }

  // Merge adjacent tokens on each visual Y-band only to detect question starts at their true left X
  const lineStartCandidates: Array<{ x: number; y: number; text: string }> = [];
  for (const bandItems of rawLinesByY.values()) {
    const ordered = [...bandItems].sort((a, b) => a.x - b.x);
    let segStartX = ordered[0].x;
    let segY = ordered[0].y;
    let segText = ordered[0].str;
    let prevEnd = ordered[0].x + ordered[0].w;
    for (let k = 1; k < ordered.length; k++) {
      const it = ordered[k];
      if (it.x - prevEnd > 14) {
        lineStartCandidates.push({ x: segStartX, y: segY, text: segText.trim() });
        segStartX = it.x;
        segY = it.y;
        segText = it.str;
      } else {
        segText += (it.x - prevEnd > 1.5 ? " " : "") + it.str;
      }
      prevEnd = it.x + it.w;
    }
    lineStartCandidates.push({ x: segStartX, y: segY, text: segText.trim() });
  }

  const qStartRegex = /^(?:Q\.?\s*)?0*\d{1,3}\s*[.)](?:\s|$)/;
  const midRightQStarts = lineStartCandidates.filter(
    (c) =>
      c.x >= pageWidth * 0.40 &&
      c.x <= pageWidth * 0.65 &&
      qStartRegex.test(c.text)
  );
  const leftQStarts = lineStartCandidates.filter(
    (c) => c.x < pageWidth * 0.35 && qStartRegex.test(c.text)
  );

  // Pick the dynamic split X right before the right-column question starts
  const splitX =
    midRightQStarts.length >= 2
      ? Math.min(...midRightQStarts.map((c) => c.x)) - 4
      : pageWidth * 0.48;

  const leftOnly = items.filter((i) => i.x < splitX && i.x + i.w < splitX + pageWidth * 0.08);
  const rightOnly = items.filter((i) => i.x >= splitX);
  const leftYs = new Set(leftOnly.map((i) => Math.round(i.y / 6)));
  const sharedBands = rightOnly.filter((i) => leftYs.has(Math.round(i.y / 6))).length;

  const isTwoColumn =
    midRightQStarts.length >= 2 &&
    leftQStarts.length >= 1 &&
    leftOnly.length >= 4 &&
    rightOnly.length >= 4 &&
    sharedBands >= 3;

  if (!isTwoColumn) {
    return groupIntoLines(items).join("\n");
  }

  const rightQuestionYs = midRightQStarts.map((c) => c.y);
  const columnTopY = Math.max(...rightOnly.map((i) => i.y), ...rightQuestionYs);
  const columnBottomY = Math.min(...rightOnly.map((i) => i.y));

  const headers: typeof items = [];
  const leftCol: typeof items = [];
  const rightCol: typeof items = [];
  const footers: typeof items = [];

  for (const item of items) {
    const spansMid = item.x < splitX - 18 && item.x + item.w > splitX + 18;
    if (item.y > columnTopY + 12 || (spansMid && item.y > (columnTopY + columnBottomY) / 2)) {
      headers.push(item);
    } else if (item.y < columnBottomY - 12 || (spansMid && item.y <= (columnTopY + columnBottomY) / 2)) {
      footers.push(item);
    } else if (item.x >= splitX) {
      rightCol.push(item);
    } else {
      leftCol.push(item);
    }
  }

  return [
    ...groupIntoLines(headers),
    ...groupIntoLines(leftCol),
    ...groupIntoLines(rightCol),
    ...groupIntoLines(footers),
  ].join("\n");
}

/**
 * Extracts PDF text using column-aware ordering via unpdf (serverless-safe).
 */
async function extractPdfTextColumnAware(dataBuffer: Buffer): Promise<string> {
  const { getDocumentProxy, extractText } = await import("unpdf");
  try {
    const pdf = await getDocumentProxy(new Uint8Array(dataBuffer));
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      const orderedText = itemsToOrderedPageText(
        content.items as unknown as PdfTextItem[],
        viewport.width
      );
      if (orderedText.trim()) {
        pageTexts.push(orderedText);
      }
    }

    const combined = pageTexts.join("\n\n");
    if (combined.trim()) return combined;
  } catch (err) {
    console.warn("Column-aware PDF extraction failed, falling back to extractText:", err);
  }

  const fallback = await extractText(new Uint8Array(dataBuffer), { mergePages: true });
  return fallback.text || "";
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
    extractedText = await extractPdfTextColumnAware(dataBuffer);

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
 * Full extraction pipeline: buffer -> column-aware text (+ OCR fallback) -> MCQ parser -> DB.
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

  let questions: ParsedQuestion[] = parseMcqsDeterministically(extractedText);
  let parserUsed = "deterministic";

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
