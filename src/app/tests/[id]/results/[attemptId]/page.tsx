import Link from "next/link";
import prisma from "@/lib/prisma";
import { getCurrentViewer, canAccessTest } from "@/lib/viewer";
import SiteHeader from "@/components/SiteHeader";
import { buttonVariants } from "@/components/ui/button";
import { CheckCircle2, XCircle, MinusCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function TestResultPage({
  params,
}: {
  params: Promise<{ id: string; attemptId: string }>;
}) {
  const viewer = await getCurrentViewer();
  const { id, attemptId } = await params;

  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      test: {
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
      },
      answers: true,
    },
  });

  if (
    !attempt ||
    !canAccessTest(attempt.test, viewer.userId) ||
    (!attempt.test.isPublic && attempt.userId !== viewer.userId)
  ) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center gap-4">
        <h1 className="text-2xl font-bold">Result not found</h1>
        <p className="text-sm text-slate-500">
          This result does not exist or belongs to another account/browser session.
        </p>
        <Link href="/mock-tests" className={buttonVariants()}>
          Browse Mock Tests
        </Link>
      </div>
    );
  }

  const totalQuestions = attempt.test.testQuestions.length;
  const marksPerQuestion = attempt.marksPerQuestion || 1;
  const negativeMarking = attempt.negativeMarking ?? 0.25;
  const maxScore = Number((totalQuestions * marksPerQuestion).toFixed(2));
  const correct = attempt.correct ?? 0;
  const incorrect = attempt.incorrect ?? 0;
  const attempted = attempt.attempted ?? 0;
  const unanswered = Math.max(0, totalQuestions - attempted);

  const answerByTestQ = new Map(
    attempt.answers.map((a) => [a.testQuestionId, a])
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 overflow-x-hidden">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />

      <main className="flex-1 px-4 py-6 sm:p-8 max-w-4xl mx-auto w-full space-y-8">
        {/* Overall Score Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 sm:p-8 text-center space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Test Completed</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 break-words">
              {attempt.test.title}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Marking Scheme: +{marksPerQuestion} Correct •{" "}
              {negativeMarking > 0 ? `-${negativeMarking}` : "0"} Wrong • 0 Unanswered
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-100 dark:border-blue-900">
              <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Score</div>
              <div className="text-xl sm:text-2xl font-bold text-blue-700 dark:text-blue-400">
                {attempt.finalScore ?? 0} / {maxScore}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-100 dark:border-green-900">
              <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Correct</div>
              <div className="text-xl sm:text-2xl font-bold text-green-700 dark:text-green-400">
                {correct}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-100 dark:border-red-900">
              <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Incorrect</div>
              <div className="text-xl sm:text-2xl font-bold text-red-700 dark:text-red-400">
                {incorrect}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="text-xs text-slate-600 dark:text-slate-400 mb-1">Unanswered</div>
              <div className="text-xl sm:text-2xl font-bold">{unanswered}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center text-sm text-slate-600 dark:text-slate-400">
            <span>Total Questions: <strong>{totalQuestions}</strong></span>
            <span>•</span>
            <span>Accuracy: <strong>{attempt.accuracy?.toFixed(1) ?? "0.0"}%</strong></span>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href={`/pdf-exam/configure/${id}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Retake Exam
            </Link>
            <Link
              href={viewer.kind === "user" ? "/dashboard" : "/mock-tests"}
              className={buttonVariants()}
            >
              {viewer.kind === "user" ? "Back to Dashboard" : "More Mock Tests"}
            </Link>
          </div>
        </div>

        {/* Per-Question Review */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold">Question-by-Question Review</h2>
          {attempt.test.testQuestions.map((tq, idx) => {
            const q = tq.question;
            const userAnswerRow = answerByTestQ.get(tq.id);
            const selectedOption = userAnswerRow?.selectedOptionId
              ? q.options.find((o) => o.id === userAnswerRow.selectedOptionId)
              : null;
            const correctOption = q.options.find((o) => o.isCorrect) || null;

            const isCorrect = !!selectedOption?.isCorrect;
            const isUnanswered = !selectedOption;
            const marksEarned = isUnanswered
              ? 0
              : isCorrect
              ? marksPerQuestion
              : -negativeMarking;

            return (
              <div
                key={tq.id}
                className={`rounded-xl border-2 bg-white dark:bg-slate-900 p-4 sm:p-6 space-y-3 ${
                  isUnanswered
                    ? "border-slate-200 dark:border-slate-800"
                    : isCorrect
                    ? "border-green-300 dark:border-green-800"
                    : "border-red-300 dark:border-red-800"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm sm:text-base">Q{idx + 1}</span>
                    {isUnanswered ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        <MinusCircle className="w-3.5 h-3.5" /> Unanswered
                      </span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300">
                        <XCircle className="w-3.5 h-3.5" /> Incorrect
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      marksEarned > 0
                        ? "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300"
                        : marksEarned < 0
                        ? "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {marksEarned > 0 ? `+${marksEarned}` : marksEarned} mark{Math.abs(marksEarned) === 1 ? "" : "s"}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-medium whitespace-pre-wrap break-words">
                  {q.text}
                </p>

                <div className="grid sm:grid-cols-2 gap-2 text-sm">
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-xs text-slate-500 mb-0.5">Your Answer</div>
                    <div
                      className={`font-medium break-words ${
                        isUnanswered
                          ? "text-slate-500"
                          : isCorrect
                          ? "text-green-700 dark:text-green-400"
                          : "text-red-700 dark:text-red-400"
                      }`}
                    >
                      {selectedOption ? selectedOption.text : "Not answered"}
                    </div>
                  </div>
                  <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900">
                    <div className="text-xs text-green-700 dark:text-green-400 mb-0.5">
                      Correct Answer
                    </div>
                    <div className="font-medium text-green-900 dark:text-green-200 break-words">
                      {correctOption ? correctOption.text : "Not set"}
                    </div>
                  </div>
                </div>

                {q.explanation && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 pt-1">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
