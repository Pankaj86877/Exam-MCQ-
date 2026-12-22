import Link from "next/link";
import prisma from "@/lib/prisma";
import { getCurrentViewer, canAccessTest } from "@/lib/viewer";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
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
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />

      <main className="flex-1 px-4 py-6 sm:p-8 max-w-4xl mx-auto w-full space-y-8">
        {/* Overall Score Card */}
        <div className="nk-card p-5 sm:p-8 text-center space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-accent text-accent-foreground mb-3">
              Result &amp; Analysis
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Aapka Result</h1>
            <p className="text-muted-foreground mt-1 break-words">
              {attempt.test.title}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              +{marksPerQuestion} sahi •{" "}
              {negativeMarking > 0 ? `-${negativeMarking}` : "0"} galat • 0 chhoda hua
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 sm:p-4 bg-accent rounded-xl border border-blue-200 dark:border-blue-900">
              <div className="text-xs text-muted-foreground mb-1">Score</div>
              <div className="text-xl sm:text-2xl font-bold nk-gradient-text">
                {attempt.finalScore ?? 0} / {maxScore}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-900">
              <div className="text-xs text-muted-foreground mb-1">Sahi</div>
              <div className="text-xl sm:text-2xl font-bold text-[#008a58] dark:text-emerald-400">
                {correct}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-900">
              <div className="text-xs text-muted-foreground mb-1">Galat</div>
              <div className="text-xl sm:text-2xl font-bold text-red-600 dark:text-red-400">
                {incorrect}
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-secondary rounded-xl border border-border">
              <div className="text-xs text-muted-foreground mb-1">Chhode hue</div>
              <div className="text-xl sm:text-2xl font-bold">{unanswered}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center text-sm text-muted-foreground">
            <span>Kul sawal: <strong className="text-foreground">{totalQuestions}</strong></span>
            <span>•</span>
            <span>Accuracy: <strong className="text-foreground">{attempt.accuracy?.toFixed(1) ?? "0.0"}%</strong></span>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href={`/pdf-exam/configure/${id}`}
              className={buttonVariants()}
            >
              Phir se test do
            </Link>
            <Link
              href={viewer.kind === "user" ? "/dashboard" : "/mock-tests"}
              className={buttonVariants({ variant: "outline" })}
            >
              {viewer.kind === "user" ? "Dashboard dekho" : "Aur mock tests dekho"}
            </Link>
          </div>
        </div>

        {/* Per-Question Review */}
        <section className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-bold">Har sawal ka sahi jawab</h2>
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
                className={`nk-card p-4 sm:p-6 space-y-3 border-2 ${
                  isUnanswered
                    ? "border-border"
                    : isCorrect
                    ? "border-emerald-300 dark:border-emerald-800"
                    : "border-red-300 dark:border-red-800"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm sm:text-base">Sawal {idx + 1}</span>
                    {isUnanswered ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-secondary text-muted-foreground">
                        <MinusCircle className="w-3.5 h-3.5" /> Chhoda hua
                      </span>
                    ) : isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-[#007a4d] dark:bg-emerald-900/40 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Sahi
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300">
                        <XCircle className="w-3.5 h-3.5" /> Galat
                      </span>
                    )}
                  </div>
                  <span
                    className={`font-mono text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      marksEarned > 0
                        ? "bg-emerald-100 text-[#007a4d] dark:bg-emerald-900/40 dark:text-emerald-300"
                        : marksEarned < 0
                        ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {marksEarned > 0 ? `+${marksEarned}` : marksEarned} mark
                  </span>
                </div>

                <p className="text-sm sm:text-base font-medium whitespace-pre-wrap break-words">
                  {q.text}
                </p>

                <div className="grid sm:grid-cols-2 gap-2 text-sm">
                  <div className="p-3 rounded-xl bg-secondary border border-border">
                    <div className="text-xs text-muted-foreground mb-0.5">Aapka jawab</div>
                    <div
                      className={`font-medium break-words ${
                        isUnanswered
                          ? "text-muted-foreground"
                          : isCorrect
                          ? "text-[#007a4d] dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }`}
                    >
                      {selectedOption ? selectedOption.text : "Jawab nahi diya"}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900">
                    <div className="text-xs text-[#007a4d] dark:text-emerald-400 mb-0.5">
                      Sahi jawab
                    </div>
                    <div className="font-medium text-emerald-950 dark:text-emerald-200 break-words">
                      {correctOption ? correctOption.text : "Set nahi hai"}
                    </div>
                  </div>
                </div>

                {q.explanation && (
                  <p className="text-xs sm:text-sm text-muted-foreground pt-1">
                    <strong>Vyakhya:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
