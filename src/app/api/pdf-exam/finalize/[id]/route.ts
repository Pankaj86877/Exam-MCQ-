import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { questions } = body;

    const pdfDoc = await prisma.pdfDocument.findUnique({
      where: { id }
    });

    if (!pdfDoc || pdfDoc.userId !== session.user.id) {
      return NextResponse.json({ message: "Document not found" }, { status: 404 });
    }

    // 1. We need a fallback "Exam" record if one doesn't exist to tie this Test to.
    // Let's create a generic "PDF Custom Exam" or find it.
    let genericExam = await prisma.exam.findFirst({
      where: { name: "Custom PDF Exams" }
    });
    
    if (!genericExam) {
      genericExam = await prisma.exam.create({
        data: {
          name: "Custom PDF Exams",
          organization: "User Uploads",
          examType: "Custom",
          status: "PUBLISHED"
        }
      });
    }

    // 2. Create the Test
    const newTest = await prisma.test.create({
      data: {
        title: `Extracted: ${pdfDoc.fileName}`,
        type: "FULL_LENGTH",
        status: "PUBLISHED",
        examId: genericExam.id,
        sourcePdfId: pdfDoc.id,
      }
    });

    // 3. Create Questions and tie them to the Test
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const parsed = q.parsedData;
      
      const createdQuestion = await prisma.question.create({
        data: {
          subject: parsed.section || "General",
          topic: parsed.topic || "General",
          difficulty: parsed.difficulty || "MODERATE",
          text: parsed.text,
          explanation: parsed.explanation || "",
          status: "PUBLISHED",
          options: {
            create: parsed.options.map((opt: any) => ({
              text: opt.text,
              isCorrect: parsed.correctAnswer === opt.label
            }))
          }
        },
        include: { options: true }
      });

      // Update the correctOptionId based on what we just inserted
      const correctOpt = createdQuestion.options.find(o => o.isCorrect);
      if (correctOpt) {
        await prisma.question.update({
          where: { id: createdQuestion.id },
          data: { correctOptionId: correctOpt.id }
        });
      }

      // Add to TestQuestion mapping
      await prisma.testQuestion.create({
        data: {
          testId: newTest.id,
          questionId: createdQuestion.id,
          order: i + 1,
        }
      });
      
      // Also update the PdfExtractedQuestion to mark it VERIFIED if it wasn't
      await prisma.pdfExtractedQuestion.update({
        where: { id: q.id },
        data: { 
          status: "VERIFIED",
          parsedJson: JSON.stringify(parsed) 
        }
      });
    }

    // 4. Update the PdfDocument status
    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "COMPLETED" }
    });

    return NextResponse.json({ message: "Exam finalized", testId: newTest.id }, { status: 200 });

  } catch (error: any) {
    console.error("Finalize error:", error);
    return NextResponse.json({ message: error.message || "Internal server error" }, { status: 500 });
  }
}
