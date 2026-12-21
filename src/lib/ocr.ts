import { createWorker } from "tesseract.js";

interface ScreenshotPage {
  data?: Uint8Array;
  pageNumber?: number;
}

interface PdfParserWithScreenshot {
  getScreenshot(options: {
    partial?: number[];
    scale?: number;
    imageBuffer?: boolean;
    imageDataUrl?: boolean;
  }): Promise<{ pages: ScreenshotPage[]; total: number }>;
}

/**
 * Runs Tesseract.js OCR on a single image buffer (PNG, JPG, JPEG, WebP).
 */
export async function ocrImageBuffer(
  imageBuffer: Buffer | Uint8Array,
  lang = "eng"
): Promise<string> {
  const worker = await createWorker(lang, undefined, { cachePath: "/tmp" });
  try {
    const buffer = Buffer.isBuffer(imageBuffer)
      ? imageBuffer
      : Buffer.from(imageBuffer);
    const {
      data: { text },
    } = await worker.recognize(buffer);
    return text.trim();
  } finally {
    await worker.terminate();
  }
}

/**
 * Runs Tesseract.js OCR on scanned PDF pages rendered via pdf-parse getScreenshot().
 * Caps at maxPages to keep processing responsive on very large scanned PDFs.
 */
export async function ocrScannedPdf(
  parser: PdfParserWithScreenshot,
  maxPages = 15,
  lang = "eng"
): Promise<{ text: string; pagesProcessed: number; totalPages: number }> {
  const firstPage = await parser.getScreenshot({
    partial: [1],
    scale: 2,
    imageBuffer: true,
    imageDataUrl: false,
  });

  const totalPages = firstPage.total || firstPage.pages.length || 0;
  const pagesToProcess = Math.min(totalPages, maxPages);
  const texts: string[] = [];

  const worker = await createWorker(lang, undefined, { cachePath: "/tmp" });
  try {
    for (let pageNum = 1; pageNum <= pagesToProcess; pageNum++) {
      const result =
        pageNum === 1
          ? firstPage
          : await parser.getScreenshot({
              partial: [pageNum],
              scale: 2,
              imageBuffer: true,
              imageDataUrl: false,
            });

      const pageData = result.pages?.[0]?.data;
      if (!pageData || pageData.length === 0) continue;

      const {
        data: { text },
      } = await worker.recognize(Buffer.from(pageData));

      if (text && text.trim()) {
        texts.push(text.trim());
      }
    }
  } finally {
    await worker.terminate();
  }

  return {
    text: texts.join("\n\n"),
    pagesProcessed: pagesToProcess,
    totalPages,
  };
}
