import Link from "next/link";
import prisma from "@/lib/prisma";
import { getCurrentViewer, canAccessTest } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";
import ConfigureClient from "./ConfigureClient";

export const dynamic = "force-dynamic";

export default async function ConfigureExamPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const viewer = await getCurrentViewer();
  const { id } = await params;

  const test = await prisma.test.findUnique({
    where: { id },
    include: {
      testQuestions: true,
    },
  });

  if (!test || !canAccessTest(test, viewer.userId)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center gap-4">
        <h1 className="text-2xl font-bold">Exam not found</h1>
        <p className="text-sm text-slate-500 max-w-md">
          This exam does not exist or is private to another user or browser session.
        </p>
        <Link href="/mock-tests" className={buttonVariants()}>
          Browse Mock Tests
        </Link>
      </div>
    );
  }

  return (
    <ConfigureClient
      isAuthenticated={viewer.kind === "user"}
      userName={viewer.name}
      test={{
        id: test.id,
        title: test.title,
        questionCount: test.testQuestions.length,
        durationMinutes: test.durationMinutes,
        marksPerQuestion: test.marksPerQuestion,
        negativeMarking: test.negativeMarking,
        isOwner: !test.isPublic && test.ownerUserId === viewer.userId,
      }}
    />
  );
}
