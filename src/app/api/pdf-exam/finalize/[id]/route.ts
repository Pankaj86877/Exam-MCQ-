import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentViewer } from "@/lib/viewer";
import { formatSafeServerError } from "@/lib/error-message";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const viewer = await getCurrentViewer();
    const { id } = await params;
    const body = await req.json();
    const { questions } = body;

    const pdfDoc = await prisma.pdfDocument.findUnique({
      where: { id },
      include: { tests: { take: 1 } },
    });

    if (!pdfDoc || !viewer.userId || pdfDoc.userId !== viewer.userId) {
      return NextResponse.json({ message: "Document not found" }, { status: 404 });
    }

    // Prevent duplicate Test creation if finalize is clicked again for the same document
    if (pdfDoc.tests.length > 0) {
      return NextResponse.json(
        {
          message: "Exam already created for this paper",
          testId: pdfDoc.tests[0].id,
          reused: true,
        },
        { status: 200 }
      );
    }

    let genericExam = await prisma.exam.findFirst({
      where: { name: "Custom PDF Exams" },
    });

    if (!genericExam) {
      genericExam = await prisma.exam.create({
        data: {
          name: "Custom PDF Exams",
          organization: "User Uploads",
          examType: "Custom",
          status: "PUBLISHED",
        },
      });
    }

    // Create private test owned strictly by this user or guest session
    const newTest = await prisma.test.create({
      data: {
        title: pdfDoc.fileName.replace(/\.(pdf|docx?|png|jpe?g|webp)$/i, ""),
        type: "FULL_LENGTH",
        status: "PUBLISHED",
        examId: genericExam.id,
        sourcePdfId: pdfDoc.id,
        ownerUserId: pdfDoc.userId,
        isPublic: false,
        fileHash: pdfDoc.fileHash,
        durationMinutes: Math.max(10, Math.round((questions?.length || 40) * 0.9)),
        marksPerQuestion: 1,
        negativeMarking: 0.25,
      },
    });

    const list = Array.isArray(questions) ? questions : [];
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      const parsed = q.parsedData || {};
      const options = Array.isArray(parsed.options) ? parsed.options : [];
      const correctLabel =
        typeof parsed.correctAnswer === "string"
          ? parsed.correctAnswer.trim().toUpperCase()
          : "";

      const createdQuestion = await prisma.question.create({
        data: {
          subject: parsed.section || "General",
          topic: parsed.topic || "General",
          difficulty: parsed.difficulty || "MODERATE",
          text: String(parsed.text || ""),
          explanation: parsed.explanation || "",
          status: "PUBLISHED",
          options: {
            create: options.map((opt: { label?: string; text?: string }) => ({
              text: String(opt.text || ""),
              isCorrect:
                !!correctLabel &&
                String(opt.label || "").trim().toUpperCase() === correctLabel,
            })),
          },
        },
        include: { options: true },
      });

      const correctOpt = createdQuestion.options.find((o) => o.isCorrect);
      if (correctOpt) {
        await prisma.question.update({
          where: { id: createdQuestion.id },
          data: { correctOptionId: correctOpt.id },
        });
      }

      await prisma.testQuestion.create({
        data: {
          testId: newTest.id,
          questionId: createdQuestion.id,
          order: i + 1,
        },
      });

      if (q.id) {
        await prisma.pdfExtractedQuestion.update({
          where: { id: q.id },
          data: {
            status: "VERIFIED",
            parsedJson: JSON.stringify(parsed),
          },
        });
      }
    }

    await prisma.pdfDocument.update({
      where: { id },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json(
      { message: "Exam finalized", testId: newTest.id },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Finalize error:", error);
    const message = formatSafeServerError(error, "Unable to save this exam.");
    return NextResponse.json({ message }, { status: 500 });
  }
}
