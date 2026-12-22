import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import {
  getOrCreateViewerUser,
  guestCookieOptions,
  canAccessTest,
} from "@/lib/viewer";
import { formatSafeServerError } from "@/lib/error-message";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const viewer = await getOrCreateViewerUser();
    const { id: testId } = await params;
    const body = await req.json();
    const userAnswers: Record<string, string> = body.answers || {};
    const markedForReview: Record<string, boolean> = body.markedForReview || {};

    const test = await prisma.test.findUnique({
      where: { id: testId },
      include: {
        testQuestions: {
          orderBy: { order: "asc" },
          include: {
            question: {
              include: {
                options: true,
              },
            },
          },
        },
      },
    });

    if (!test || !canAccessTest(test, viewer.userId)) {
      return NextResponse.json({ message: "Test not found" }, { status: 404 });
    }

    const marksPerQuestion =
      typeof body.marksPerQuestion === "number" && body.marksPerQuestion > 0
        ? body.marksPerQuestion
        : test.marksPerQuestion;
    const negativeMarking =
      typeof body.negativeMarking === "number" && body.negativeMarking >= 0
        ? body.negativeMarking
        : test.negativeMarking;

    let correct = 0;
    let incorrect = 0;
    let attempted = 0;
    const totalQuestions = test.testQuestions.length;

    const answerRows: Array<{
      testQuestionId: string;
      selectedOptionId: string | null;
      status: string;
    }> = [];

    for (const tq of test.testQuestions) {
      const selectedOptionId = userAnswers[tq.question.id] || null;
      const isMarked = !!markedForReview[tq.question.id];

      if (selectedOptionId) {
        const selectedOption = tq.question.options.find(
          (o) => o.id === selectedOptionId
        );
        if (selectedOption) {
          attempted += 1;
          if (selectedOption.isCorrect) {
            correct += 1;
          } else {
            incorrect += 1;
          }
        }
      }

      answerRows.push({
        testQuestionId: tq.id,
        selectedOptionId,
        status: isMarked
          ? selectedOptionId
            ? "ANSWERED_AND_MARKED"
            : "MARKED_FOR_REVIEW"
          : selectedOptionId
          ? "ANSWERED"
          : "SKIPPED",
      });
    }

    const rawScore = Number(
      (correct * marksPerQuestion - incorrect * negativeMarking).toFixed(2)
    );
    const finalScore = rawScore;
    const accuracy = attempted > 0 ? (correct / attempted) * 100 : 0;

    const attempt = await prisma.testAttempt.create({
      data: {
        userId: viewer.userId,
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
        marksPerQuestion,
        negativeMarking,
        answers: {
          create: answerRows,
        },
      },
    });

    const response = NextResponse.json(
      {
        message: "Test submitted",
        attemptId: attempt.id,
        score: finalScore,
        maxScore: Number((totalQuestions * marksPerQuestion).toFixed(2)),
        correct,
        incorrect,
        unanswered: totalQuestions - attempted,
      },
      { status: 200 }
    );

    if (viewer.newGuestToken) {
      response.cookies.set({
        ...guestCookieOptions(),
        value: viewer.newGuestToken,
      });
    }

    return response;
  } catch (error: unknown) {
    console.error("Test submit error:", error);
    return NextResponse.json(
      {
        message: formatSafeServerError(
          error,
          "Unable to submit your test. Please try again."
        ),
      },
      { status: 500 }
    );
  }
}
