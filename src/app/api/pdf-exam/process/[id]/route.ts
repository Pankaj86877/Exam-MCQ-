import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { extractAndSaveQuestions } from "@/lib/extract-document";
import fs from "fs/promises";
import path from "path";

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

    const message =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ message }, { status: 500 });
  }
}
