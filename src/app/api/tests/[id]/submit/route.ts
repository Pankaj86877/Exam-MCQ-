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

    const { id: testId } = await params;
    const body = await req.json();
    const userAnswers: Record<string, string> = body.answers || {}; // questionId -> selectedOptionId

    // 1. Fetch test details with all questions and correct answers
    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        testQuestions: {
          include: {
            question: {
              include: {
                options: true,
              }
            }
          }
        }
      }
    });

    if (!test) {
      return NextResponse.json({ message: "Test not found" }, { status: 404 });
    }

    let correct = 0;
    let incorrect = 0;
    const attempted = Object.keys(userAnswers).length;
    const totalQuestions = test.testQuestions.length;

    // 2. Evaluate answers
    test.testQuestions.forEach((tq) => {
      const selectedOptionId = userAnswers[tq.question.id];
      if (selectedOptionId) {
        const selectedOption = tq.question.options.find(o => o.id === selectedOptionId);
        if (selectedOption && selectedOption.isCorrect) {
          correct += 1;
        } else {
          incorrect += 1;
        }
      }
    });

    // 3. Calculate score (assuming +1 for correct, -0.25 for incorrect as standard banking exams)
    const rawScore = correct * 1 - incorrect * 0.25;
    const finalScore = Math.max(0, rawScore);
    const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;

    // 4. Save Attempt
    const attempt = await prisma.testAttempt.create({
      data: {
        userId: session.user.id,
        testId: test.id,
        status: "COMPLETED",
        endTime: new Date(),
        totalQuestions,
        attempted,
        correct,
        incorrect,
        rawScore,
        finalScore,
        accuracy,
      }
    });

    // We can also save individual answers to the `Answer` model for deep analytics later.
    // For now, returning the attempt is sufficient for the MVP flow.

    return NextResponse.json({ 
      message: "Test submitted", 
      attemptId: attempt.id,
      score: finalScore
    }, { status: 200 });

  } catch (error: any) {
    console.error("Test submit error:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
