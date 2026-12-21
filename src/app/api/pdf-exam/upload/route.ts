import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateGuestUser } from "@/lib/guest";
import fs from "fs/promises";
import path from "path";

export async function POST(req: Request) {
  try {
    const guestUser = await getOrCreateGuestUser();

    const formData = await req.formData();
    const file = formData.get("pdf") as File;

    if (!file) {
      return NextResponse.json({ message: "No file uploaded" }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ message: "File must be a PDF" }, { status: 400 });
    }

    // Convert file to buffer and save to public/uploads
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const filename = `${uniqueSuffix}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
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
