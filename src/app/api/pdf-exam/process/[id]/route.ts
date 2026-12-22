import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentViewer } from "@/lib/viewer";
import { extractAndSaveQuestions } from "@/lib/extract-document";
import { formatSafeServerError } from "@/lib/error-message";
import fs from "fs/promises";
import path from "path";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const viewer = await getCurrentViewer();
    const pdfDoc = await prisma.pdfDocument.findUnique({
      where: { id },
    });

    if (!pdfDoc || !viewer.userId || pdfDoc.userId !== viewer.userId) {
      return NextResponse.json({ message: "Document not found" }, { status: 404 });
    }

    if (pdfDoc.filePath.startsWith("in-memory:")) {
      return NextResponse.json(
        {
          message:
            "This file was processed in memory during upload. Please re-upload to extract again.",
        },
        { status: 400 }
      );
    }

    const fullPath = path.join(process.cwd(), "public", pdfDoc.filePath);
    const dataBuffer = await fs.readFile(fullPath);
    const ext = path.extname(pdfDoc.filePath).toLowerCase();

    const result = await extractAndSaveQuestions(id, dataBuffer, ext);

    return NextResponse.json({
      message: "Processed successfully",
      ...result,
    });
  } catch (error: unknown) {
    console.error("PDF Process error:", error);

    await prisma.pdfDocument
      .update({
        where: { id },
        data: { status: "ERROR" },
      })
      .catch(() => {});

    const message = formatSafeServerError(
      error,
      "Unable to process this document right now."
    );
    return NextResponse.json({ message }, { status: 500 });
  }
}
