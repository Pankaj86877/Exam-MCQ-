import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export default async function TestResultPage({ params }: { params: Promise<{ id: string, attemptId: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const { id, attemptId } = await params;

  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: { test: true }
  });

  if (!attempt || attempt.userId !== session.user.id) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <h1 className="text-2xl font-bold">Result not found or unauthorized</h1>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <Link className="flex items-center justify-center" href="/">
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
          </span>
        </Link>
        <div className="ml-auto flex gap-4">
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 p-8 flex flex-col items-center justify-center">
        <div className="max-w-2xl w-full bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-2">Test Completed</h1>
          <p className="text-slate-500 dark:text-slate-400 mb-8">{attempt.test.title}</p>
          
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-sm text-slate-500 mb-1">Score</div>
              <div className="text-2xl font-bold text-blue-600">{attempt.finalScore}</div>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-sm text-slate-500 mb-1">Accuracy</div>
              <div className="text-2xl font-bold text-green-600">{attempt.accuracy?.toFixed(1)}%</div>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-sm text-slate-500 mb-1">Attempted</div>
              <div className="text-2xl font-bold">{attempt.attempted} / {attempt.totalQuestions}</div>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-100 dark:border-slate-800">
              <div className="text-sm text-slate-500 mb-1">Incorrect</div>
              <div className="text-2xl font-bold text-red-600">{attempt.incorrect}</div>
            </div>
          </div>

          <div className="flex gap-4 justify-center">
            <Link href={`/tests/${id}/review/${attemptId}`} className={buttonVariants({ variant: "outline" })}>
              Review Answers
            </Link>
            <Link href="/dashboard" className={buttonVariants()}>
              Continue Practice
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
