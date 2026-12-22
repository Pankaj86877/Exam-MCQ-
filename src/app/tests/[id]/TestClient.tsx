"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Flag, Grid3X3, X, AlertTriangle, RotateCcw } from "lucide-react";

interface ExamOption {
  id: string;
  text: string;
}

interface ExamQuestion {
  testQuestionId: string;
  id: string;
  subject: string;
  topic: string;
  text: string;
  options: ExamOption[];
}

function fisherYatesShuffle<T>(input: T[]): T[] {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function TestClient({
  testId,
  title,
  questions: initialQuestions,
  shuffle,
  durationMinutes,
  marksPerQuestion,
  negativeMarking,
}: {
  testId: string;
  title: string;
  questions: ExamQuestion[];
  shuffle: boolean;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarking: number;
}) {
  const router = useRouter();
  // Shuffle on client mount so every attempt gets a fresh question & option order (no hydration mismatch)
  const [questions, setQuestions] = useState<ExamQuestion[]>(initialQuestions);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPaletteDrawer, setShowPaletteDrawer] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const markedRef = useRef(markedForReview);
  answersRef.current = answers;
  markedRef.current = markedForReview;

  useEffect(() => {
    if (shuffle) {
      setQuestions(
        fisherYatesShuffle(initialQuestions).map((q) => ({
          ...q,
          options: fisherYatesShuffle(q.options),
        }))
      );
    } else {
      setQuestions(initialQuestions);
    }
  }, [initialQuestions, shuffle]);

  const submitExamNow = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setIsSubmitting(true);
    setShowSubmitModal(false);

    try {
      const response = await fetch(`/api/tests/${testId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answersRef.current,
          markedForReview: markedRef.current,
          marksPerQuestion,
          negativeMarking,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/tests/${testId}/results/${data.attemptId}`);
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.message || "Failed to submit test. Please try again.");
        submittedRef.current = false;
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("Submission error:", err);
      alert("Network error submitting test. Please try again.");
      submittedRef.current = false;
      setIsSubmitting(false);
    }
  }, [testId, marksPerQuestion, negativeMarking, router]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          void submitExamNow();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [submitExamNow]);

  const currentQuestion = questions[currentQuestionIndex];
  const answeredCount = questions.filter((q) => !!answers[q.id]).length;
  const markedCount = questions.filter((q) => !!markedForReview[q.id]).length;
  const unansweredCount = questions.length - answeredCount;
  const isCurrentMarked = currentQuestion ? !!markedForReview[currentQuestion.id] : false;

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
  };

  const handleOptionSelect = (optionId: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionId,
    }));
  };

  const handleClearResponse = () => {
    if (!currentQuestion) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.id];
      return next;
    });
  };

  const handleToggleMarkForReview = () => {
    if (!currentQuestion) return;
    setMarkedForReview((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((i) => i + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((i) => i - 1);
    }
  };

  const renderPaletteGrid = (closeOnPick = false) => (
    <>
      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => {
          const isAnswered = !!answers[q.id];
          const isMarked = !!markedForReview[q.id];
          const isCurrent = idx === currentQuestionIndex;

          // Flagged / Marked for Review MUST show amber/purple (NEVER plain green!)
          let btnClass =
            "border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
          if (isMarked && isAnswered) {
            btnClass =
              "bg-purple-600 text-white border-purple-700 hover:bg-purple-700";
          } else if (isMarked) {
            btnClass =
              "bg-amber-400 text-amber-950 border-amber-500 hover:bg-amber-500 font-bold";
          } else if (isAnswered) {
            btnClass =
              "bg-green-600 text-white border-green-700 hover:bg-green-700";
          }

          if (isCurrent) {
            btnClass += " ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-950";
          }

          return (
            <button
              key={q.id}
              type="button"
              data-palette-index={idx + 1}
              data-status={
                isMarked && isAnswered
                  ? "answered-marked"
                  : isMarked
                  ? "marked"
                  : isAnswered
                  ? "answered"
                  : "unanswered"
              }
              onClick={() => {
                setCurrentQuestionIndex(idx);
                if (closeOnPick) setShowPaletteDrawer(false);
              }}
              className={`relative w-full aspect-square max-w-[44px] rounded-md flex items-center justify-center font-medium text-sm transition-all ${btnClass}`}
            >
              {idx + 1}
              {isMarked && (
                <Flag className="w-2.5 h-2.5 absolute top-0.5 right-0.5 fill-current" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-green-600 inline-block" />
            <span>Answered</span>
          </div>
          <span className="font-semibold">{answeredCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-amber-400 inline-block" />
            <span>Marked for Review</span>
          </div>
          <span className="font-semibold">{markedCount}</span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-purple-600 inline-block" />
            <span>Answered + Marked</span>
          </div>
          <span className="font-semibold">
            {questions.filter((q) => !!answers[q.id] && !!markedForReview[q.id]).length}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white inline-block" />
            <span>Not Answered</span>
          </div>
          <span className="font-semibold">{unansweredCount}</span>
        </div>
      </div>
    </>
  );

  if (!currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-slate-600">This test has no questions.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden bg-slate-100 dark:bg-slate-900">
      {/* Compact Responsive Header — Timer, Palette, Submit always visible on 360px */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 border-b bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="min-w-0 flex-1">
          <h1 className="font-bold text-xs sm:text-base truncate">{title}</h1>
          <p className="text-[11px] text-slate-500 hidden sm:block">
            Marking: +{marksPerQuestion} / {negativeMarking > 0 ? `-${negativeMarking}` : "0"}
            {shuffle ? " • Shuffled" : ""}
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            className={`font-mono text-xs sm:text-lg font-semibold px-2 sm:px-3 py-1 rounded-md whitespace-nowrap ${
              timeLeft <= 300
                ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                : "bg-slate-100 dark:bg-slate-800"
            }`}
          >
            {formatTime(timeLeft)}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="lg:hidden px-2 whitespace-nowrap"
            onClick={() => setShowPaletteDrawer(true)}
            aria-label="Open question palette"
          >
            <Grid3X3 className="w-4 h-4 sm:mr-1" />
            <span className="hidden sm:inline">Palette</span>
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="px-2.5 sm:px-4 whitespace-nowrap"
            onClick={() => setShowSubmitModal(true)}
            disabled={isSubmitting}
          >
            {isSubmitting ? "..." : "Submit"}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 min-w-0">
        <main className="flex-1 min-w-0 flex flex-col p-3 sm:p-6 pb-24 lg:pb-6">
          <Card className="flex-1 shadow-sm border-slate-200 dark:border-slate-800">
            <CardContent className="p-4 sm:p-8 flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                    Q{currentQuestionIndex + 1} / {questions.length}
                  </span>
                  {isCurrentMarked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      <Flag className="w-3 h-3 fill-current" /> Marked
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full dark:bg-blue-900/30 dark:text-blue-400">
                  +{marksPerQuestion} / {negativeMarking > 0 ? `-${negativeMarking}` : "0"}
                </span>
              </div>

              <div className="text-base sm:text-lg font-medium text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words">
                {currentQuestion.text}
              </div>

              <div className="space-y-2.5">
                {currentQuestion.options.map((option, idx) => {
                  const isSelected = answers[currentQuestion.id] === option.id;
                  const label = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleOptionSelect(option.id)}
                      className={`w-full text-left p-3 sm:p-4 rounded-xl border-2 transition-all flex items-start gap-3 ${
                        isSelected
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-500"
                          : "border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <span
                        className={`flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full text-xs sm:text-sm font-bold shrink-0 ${
                          isSelected
                            ? "bg-blue-600 text-white"
                            : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {label}
                      </span>
                      <span
                        className={`text-sm sm:text-base break-words pt-0.5 ${
                          isSelected
                            ? "font-medium text-blue-900 dark:text-blue-100"
                            : "text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {option.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              {answers[currentQuestion.id] && (
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearResponse}
                    className="text-slate-500 hover:text-red-600"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Clear Response
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Desktop Action Bar */}
          <div className="hidden lg:flex mt-5 items-center justify-between gap-3">
            <div className="flex gap-2">
              <Button variant="outline" size="lg" onClick={handlePrev} disabled={currentQuestionIndex === 0}>
                Previous
              </Button>
              <Button
                variant={isCurrentMarked ? "default" : "outline"}
                size="lg"
                onClick={handleToggleMarkForReview}
                className={
                  isCurrentMarked
                    ? "bg-amber-400 hover:bg-amber-500 text-amber-950 border-amber-500"
                    : ""
                }
              >
                <Flag className={`w-4 h-4 mr-2 ${isCurrentMarked ? "fill-current" : ""}`} />
                {isCurrentMarked ? "Unmark Review" : "Mark for Review"}
              </Button>
            </div>
            <Button
              size="lg"
              onClick={handleNext}
              disabled={currentQuestionIndex === questions.length - 1}
            >
              Next
            </Button>
          </div>
        </main>

        {/* Desktop Right Palette */}
        <aside className="hidden lg:flex w-80 bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 p-6 flex-col overflow-y-auto">
          <h2 className="font-semibold mb-4 text-slate-700 dark:text-slate-300">
            Question Palette
          </h2>
          {renderPaletteGrid(false)}
        </aside>
      </div>

      {/* Mobile Sticky Bottom Action Bar (fits cleanly inside 360px!) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 px-2 py-2 flex items-center justify-between gap-1.5 shadow-lg">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handlePrev}
          disabled={currentQuestionIndex === 0}
          className="flex-1 whitespace-nowrap px-2 text-xs"
        >
          Prev
        </Button>
        <Button
          type="button"
          variant={isCurrentMarked ? "default" : "outline"}
          size="sm"
          onClick={handleToggleMarkForReview}
          className={`flex-[1.3] whitespace-nowrap px-2 text-xs ${
            isCurrentMarked
              ? "bg-amber-400 hover:bg-amber-500 text-amber-950 border-amber-500"
              : ""
          }`}
        >
          <Flag className={`w-3.5 h-3.5 mr-1 ${isCurrentMarked ? "fill-current" : ""}`} />
          {isCurrentMarked ? "Marked" : "Review"}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleNext}
          disabled={currentQuestionIndex === questions.length - 1}
          className="flex-1 whitespace-nowrap px-2 text-xs"
        >
          Next
        </Button>
      </nav>

      {/* Mobile Palette Slide-Over Drawer */}
      {showPaletteDrawer && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="w-[85vw] max-w-xs h-full bg-white dark:bg-slate-950 p-4 flex flex-col overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-base">Question Palette</h2>
              <button
                type="button"
                aria-label="Close palette"
                onClick={() => setShowPaletteDrawer(false)}
                className="p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderPaletteGrid(true)}
          </div>
        </div>
      )}

      {/* Pre-Submit Confirmation Modal with Unanswered Warning */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 space-y-5">
            <h2 className="text-xl font-bold">Submit Exam?</h2>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900">
                <div className="text-xl font-bold text-green-700 dark:text-green-300">
                  {answeredCount}
                </div>
                <div className="text-[11px] text-green-800 dark:text-green-400">Answered</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <div className="text-xl font-bold">{unansweredCount}</div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Unanswered</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                <div className="text-xl font-bold text-amber-700 dark:text-amber-300">
                  {markedCount}
                </div>
                <div className="text-[11px] text-amber-800 dark:text-amber-400">Marked</div>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 flex items-start gap-2 text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Warning: You still have <strong>{unansweredCount}</strong> unanswered{" "}
                  {unansweredCount === 1 ? "question" : "questions"}.
                </span>
              </div>
            )}

            <div className="flex gap-3 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowSubmitModal(false)}
                disabled={isSubmitting}
              >
                Keep Practicing
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => void submitExamNow()}
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Confirm Submit"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
