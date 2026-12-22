import crypto from "crypto";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateViewerUser, guestCookieOptions } from "@/lib/viewer";
import { extractAndSaveQuestions } from "@/lib/extract-document";
import { formatSafeServerError } from "@/lib/error-message";
import fs from "fs/promises";
import path from "path";

const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".webp"];
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/png",
  "image/jpeg",
  "image/webp",
];

function hasValidMagicBytes(ext: string, buffer: Buffer): boolean {
  if (ext === ".pdf") {
    return buffer.subarray(0, 1024).toString("latin1").includes("%PDF");
  }
  if (ext === ".docx") {
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  if (ext === ".doc") {
    const isOle2 =
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0;
    const isRtf = buffer.subarray(0, 5).toString("ascii") === "{\\rtf";
    return isOle2 || isRtf;
  }
  if (ext === ".png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === ".jpg" || ext === ".jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === ".webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

function attachGuestCookie(res: NextResponse, newGuestToken: string | null) {
  if (newGuestToken) {
    res.cookies.set({ ...guestCookieOptions(), value: newGuestToken });
  }
  return res;
}

export async function POST(req: Request) {
  let createdDocId: string | null = null;
  let newGuestToken: string | null = null;

  try {
    const url = new URL(req.url);
    const force = url.searchParams.get("force") === "true";

    const viewer = await getOrCreateViewerUser();
    newGuestToken = viewer.newGuestToken;

    const formData = await req.formData();
    const file = (formData.get("file") || formData.get("pdf")) as File | null;

    if (!file) {
      return attachGuestCookie(
        NextResponse.json({ message: "No file uploaded" }, { status: 400 }),
        newGuestToken
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.includes(ext);
    const hasAllowedMime = ALLOWED_MIME_TYPES.includes(file.type);

    if (!hasAllowedExt && !hasAllowedMime) {
      return attachGuestCookie(
        NextResponse.json(
          { message: "File must be a PDF, DOC, DOCX, PNG, JPG, or WebP file." },
          { status: 400 }
        ),
        newGuestToken
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const mimeToExt: Record<string, string> = {
      "application/pdf": ".pdf",
      "application/msword": ".doc",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
      "image/png": ".png",
      "image/jpeg": ".jpg",
      "image/webp": ".webp",
    };

    const resolvedExt = hasAllowedExt ? ext : mimeToExt[file.type] || ".pdf";

    if (!hasValidMagicBytes(resolvedExt, buffer)) {
      return attachGuestCookie(
        NextResponse.json(
          { message: `Invalid ${resolvedExt.slice(1).toUpperCase()} file content.` },
          { status: 400 }
        ),
        newGuestToken
      );
    }

    const fileHash = crypto.createHash("sha256").update(buffer).digest("hex");

    // Duplicate detection scoped strictly to this viewer (user or guest browser)
    if (!force) {
      const existingDoc = await prisma.pdfDocument.findFirst({
        where: {
          userId: viewer.userId,
          fileHash,
          status: { in: ["REVIEW_PENDING", "COMPLETED"] },
        },
        include: {
          tests: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { uploadedAt: "desc" },
      });

      if (existingDoc) {
        const existingTest = existingDoc.tests[0] || null;
        return attachGuestCookie(
          NextResponse.json(
            {
              duplicate: true,
              message: existingTest
                ? `You already created a test from "${existingDoc.fileName}".`
                : `You already uploaded "${existingDoc.fileName}".`,
              existingDocumentId: existingDoc.id,
              existingTestId: existingTest?.id || null,
              existingTitle: existingTest?.title || existingDoc.fileName,
            },
            { status: 409 }
          ),
          newGuestToken
        );
      }
    }

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filenameWithExt = sanitizedName.toLowerCase().endsWith(resolvedExt)
      ? sanitizedName
      : `${sanitizedName}${resolvedExt}`;
    const filename = `${uniqueSuffix}-${filenameWithExt}`;

    let storedPath = `in-memory:${filename}`;
    if (process.env.VERCEL !== "1") {
      try {
        const uploadsDir = path.join(process.cwd(), "public", "uploads");
        await fs.mkdir(uploadsDir, { recursive: true });
        await fs.writeFile(path.join(uploadsDir, filename), buffer);
        storedPath = `/uploads/${filename}`;
      } catch (fsErr) {
        console.warn("Skipping disk write (read-only filesystem):", fsErr);
      }
    }

    const pdfDoc = await prisma.pdfDocument.create({
      data: {
        userId: viewer.userId,
        fileName: file.name,
        filePath: storedPath,
        fileHash,
        status: "UPLOADED",
      },
    });
    createdDocId = pdfDoc.id;

    const result = await extractAndSaveQuestions(pdfDoc.id, buffer, resolvedExt);

    return attachGuestCookie(
      NextResponse.json(
        {
          message: "File uploaded and processed successfully",
          documentId: pdfDoc.id,
          processed: true,
          ...result,
        },
        { status: 200 }
      ),
      newGuestToken
    );
  } catch (error: unknown) {
    console.error("Upload/process error:", error);

    if (createdDocId) {
      await prisma.pdfDocument
        .update({
          where: { id: createdDocId },
          data: { status: "ERROR" },
        })
        .catch(() => {});
    }

    const message = formatSafeServerError(
      error,
      "Unable to process this file right now."
    );
    return attachGuestCookie(
      NextResponse.json({ message }, { status: 500 }),
      newGuestToken
    );
  }
}
