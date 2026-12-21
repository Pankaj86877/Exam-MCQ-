import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateGuestUser } from "@/lib/guest";
import fs from "fs/promises";
import path from "path";

const ALLOWED_EXTENSIONS = [".pdf", ".doc", ".docx"];
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

function hasValidMagicBytes(ext: string, buffer: Buffer): boolean {
  if (ext === ".pdf") {
    return buffer.subarray(0, 4).toString("ascii") === "%PDF";
  }
  if (ext === ".docx") {
    // DOCX is a ZIP container starting with PK\x03\x04 (or empty/spanned PK\x05\x06)
    return buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  if (ext === ".doc") {
    // Legacy binary Word OLE2 header D0 CF 11 E0, or RTF "{\rtf" saved with .doc extension
    const isOle2 =
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0;
    const isRtf = buffer.subarray(0, 5).toString("ascii") === "{\\rtf";
    return isOle2 || isRtf;
  }
  return false;
}

export async function POST(req: Request) {
  try {
    const guestUser = await getOrCreateGuestUser();

    const formData = await req.formData();
    const file = (formData.get("file") || formData.get("pdf")) as File | null;

    if (!file) {
      return NextResponse.json({ message: "No file uploaded" }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const hasAllowedExt = ALLOWED_EXTENSIONS.includes(ext);
    const hasAllowedMime = ALLOWED_MIME_TYPES.includes(file.type);

    if (!hasAllowedExt && !hasAllowedMime) {
      return NextResponse.json(
        { message: "File must be a PDF, DOC, or DOCX document" },
        { status: 400 }
      );
    }

    // Convert file to buffer and save to public/uploads
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const resolvedExt = hasAllowedExt
      ? ext
      : file.type === "application/pdf"
      ? ".pdf"
      : file.type === "application/msword"
      ? ".doc"
      : ".docx";

    if (!hasValidMagicBytes(resolvedExt, buffer)) {
      return NextResponse.json(
        { message: `Invalid ${resolvedExt.slice(1).toUpperCase()} file content.` },
        { status: 400 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    // Generate unique filename preserving the validated extension
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const filenameWithExt = sanitizedName.toLowerCase().endsWith(resolvedExt)
      ? sanitizedName
      : `${sanitizedName}${resolvedExt}`;
    const filename = `${uniqueSuffix}-${filenameWithExt}`;
    const filePath = path.join(uploadsDir, filename);

    await fs.writeFile(filePath, buffer);

    // Save to database
    const pdfDoc = await prisma.pdfDocument.create({
      data: {
        userId: guestUser.id,
        fileName: file.name,
        filePath: `/uploads/${filename}`,
        status: "UPLOADED",
      }
    });

    return NextResponse.json({ 
      message: "File uploaded successfully",
      documentId: pdfDoc.id
    }, { status: 200 });

  } catch (error: any) {
    console.error("Upload error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
