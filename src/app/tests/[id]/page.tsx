import Link from "next/link";
import prisma from "@/lib/prisma";
import { getCurrentViewer, canAccessTest } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";
import TestClient from "./TestClient";

export const dynamic = "force-dynamic";

export default async function TestPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    shuffle?: string;
    dur?: string;
    marks?: string;
    neg?: string;
  }>;
}) {
  const viewer = await getCurrentViewer();
  const { id } = await params;
  const sp = await searchParams;

  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      exam: true,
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
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center gap-4">
        <h1 className="text-2xl font-bold">Test not found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This test does not exist or is private to another user or browser session.
        </p>
        <Link href="/mock-tests" className={buttonVariants()}>
          Browse Mock Tests
        </Link>
      </div>
    );
  }

  const shuffle = sp.shuffle !== "0"; // ON by default
  const durationMinutes =
    sp.dur && Number(sp.dur) > 0 ? Math.round(Number(sp.dur)) : test.durationMinutes || 60;
  const marksPerQuestion =
    sp.marks && Number(sp.marks) > 0 ? Number(sp.marks) : test.marksPerQuestion || 1;
  const negativeMarking =
    sp.neg !== undefined && Number(sp.neg) >= 0
      ? Number(sp.neg)
      : test.negativeMarking ?? 0.25;

  // Strip isCorrect before sending options to the client
  const secureQuestions = test.testQuestions.map((tq) => ({
    testQuestionId: tq.id,
    id: tq.question.id,
    subject: tq.question.subject,
    topic: tq.question.topic,
    text: tq.question.text,
    options: tq.question.options.map((opt) => ({
      id: opt.id,
      text: opt.text,
    })),
  }));

  return (
    <TestClient
      testId={test.id}
      title={test.title}
      questions={secureQuestions}
      shuffle={shuffle}
      durationMinutes={durationMinutes}
      marksPerQuestion={marksPerQuestion}
      negativeMarking={negativeMarking}
    />
  );
}
