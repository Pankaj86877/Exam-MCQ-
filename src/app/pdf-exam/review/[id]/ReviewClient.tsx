"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import NeepankLogo from "@/components/NeepankLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, AlertTriangle, CheckCircle2, ChevronRight, Edit2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ParsedQuestionView {
  id: string;
  questionNumber: number | null;
  confidence: number | null;
  status: string;
  parsed: {
    questionNumber?: number;
    text: string;
    options?: Array<{ label?: string; text: string }>;
    correctAnswer?: string | null;
    explanation?: string | null;
    section?: string;
    topic?: string;
    difficulty?: string;
  };
  isEditing: boolean;
}

export default function ReviewClient({
  document,
}: {
  document: {
    id: string;
    fileName: string;
    questions: Array<{
      id: string;
      questionNumber: number | null;
      parsedJson: string | null;
      confidence: number | null;
      status: string;
    }>;
  };
}) {
  const router = useRouter();
  const [questions, setQuestions] = useState<ParsedQuestionView[]>(
    document.questions.map((q) => ({
      id: q.id,
      questionNumber: q.questionNumber,
      confidence: q.confidence,
      status: q.status,
      parsed: JSON.parse(q.parsedJson || "{}"),
      isEditing: false,
    }))
  );
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [filterUnverified, setFilterUnverified] = useState(false);

  const summary = useMemo(() => {
    const seen = new Set<number>();
    let maxNum = 0;
    let answeredCount = 0;
    for (const q of questions) {
      const n = Number(q.parsed.questionNumber || q.questionNumber || 0);
      if (n > 0) {
        seen.add(n);
        if (n > maxNum) maxNum = n;
      }
      if (q.parsed.correctAnswer && String(q.parsed.correctAnswer).trim()) {
        answeredCount++;
      }
    }
    const missingNumbers: number[] = [];
    for (let n = 1; n <= maxNum; n++) {
      if (!seen.has(n)) missingNumbers.push(n);
    }
    return {
      total: questions.length,
      answeredCount,
      missingNumbers,
    };
  }, [questions]);

  const toggleEdit = (index: number) => {
    const next = [...questions];
    next[index] = { ...next[index], isEditing: !next[index].isEditing };
    setQuestions(next);
  };

  const updateQuestion = (index: number, field: string, value: string | number) => {
    const next = [...questions];
    next[index] = {
      ...next[index],
      status: "VERIFIED",
      parsed: { ...next[index].parsed, [field]: value },
    };
    setQuestions(next);
  };

  const updateOption = (qIndex: number, optIndex: number, text: string) => {
    const next = [...questions];
    const opts = [...(next[qIndex].parsed.options || [])];
    opts[optIndex] = { ...opts[optIndex], text };
    next[qIndex] = {
      ...next[qIndex],
      status: "VERIFIED",
      parsed: { ...next[qIndex].parsed, options: opts },
    };
    setQuestions(next);
  };

  const markVerified = (index: number) => {
    const next = [...questions];
    next[index] = { ...next[index], status: "VERIFIED" };
    setQuestions(next);
  };

  const handleFinalize = async () => {
    setIsFinalizing(true);
    try {
      const response = await fetch(`/api/pdf-exam/finalize/${document.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questions: questions.map((q) => ({
            id: q.id,
            parsedData: q.parsed,
          })),
        }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/pdf-exam/configure/${data.testId}`);
      } else {
        const err = await response.json().catch(() => ({}));
        alert(err.message || "Failed to finalize exam. Please check all questions.");
        setIsFinalizing(false);
      }
    } catch (err) {
      console.error(err);
      alert("Network error while saving exam.");
      setIsFinalizing(false);
    }
  };

  const displayedQuestions = filterUnverified
    ? questions.filter((q) => q.status === "UNVERIFIED" || (q.confidence !== null && q.confidence < 0.8))
    : questions;

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="h-[3px] w-full nk-topbar-accent" />
        <div className="max-w-5xl mx-auto px-4 min-h-15 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <a href="/" className="inline-flex items-center shrink-0">
              <NeepankLogo size="sm" />
            </a>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 hidden sm:inline" />
            <span className="text-sm font-medium hidden sm:inline whitespace-nowrap">Sawal Review</span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              size="sm"
              variant="outline"
              onClick={() => setFilterUnverified(!filterUnverified)}
              className="whitespace-nowrap"
            >
              {filterUnverified ? "Sab dikhao" : "Sirf check wale"}
            </Button>
            <Button size="sm" onClick={handleFinalize} disabled={isFinalizing} className="whitespace-nowrap">
              {isFinalizing ? "Save ho raha..." : "Save & Test setup"}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:p-6 max-w-5xl mx-auto w-full space-y-6">
        <div className="space-y-3">
          <h1 className="text-xl sm:text-2xl font-bold break-words">{document.fileName}</h1>

          {/* Review Summary Banner */}
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {summary.total} questions found
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300">
              {summary.answeredCount} with answer key
            </span>
            {summary.total - summary.answeredCount > 0 && (
              <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {summary.total - summary.answeredCount} missing answer key
              </span>
            )}
          </div>

          {/* Numbering Gap Warning */}
          {summary.missingNumbers.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-200 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
              <div className="text-sm">
                <p className="font-semibold">
                  Warning: Question numbering has gaps ({summary.missingNumbers.length} missing)
                </p>
                <p className="mt-0.5">
                  Missing question number{summary.missingNumbers.length === 1 ? "" : "s"}:{" "}
                  <span className="font-mono font-medium">
                    {summary.missingNumbers.slice(0, 25).join(", ")}
                    {summary.missingNumbers.length > 25 ? ` ... (+${summary.missingNumbers.length - 25} more)` : ""}
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {displayedQuestions.map((q) => {
            const actualIndex = questions.findIndex((item) => item.id === q.id);
            const isUnverified = q.status === "UNVERIFIED" || (q.confidence !== null && q.confidence < 0.8);

            return (
              <Card
                key={q.id}
                className={`border-2 ${
                  isUnverified
                    ? "border-amber-400 dark:border-amber-700 shadow-sm"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <CardHeader className="py-3 px-4 sm:px-6 border-b bg-slate-50/50 dark:bg-slate-900/50 flex flex-row items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base sm:text-lg">
                      Question {q.parsed.questionNumber || actualIndex + 1}
                    </CardTitle>
                    {isUnverified ? (
                      <span className="flex items-center text-xs font-medium text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full dark:bg-amber-900/40 dark:text-amber-400">
                        <AlertCircle className="w-3 h-3 mr-1" /> Needs Review
                      </span>
                    ) : (
                      <span className="flex items-center text-xs font-medium text-green-700 bg-green-100 px-2 py-0.5 rounded-full dark:bg-green-900/40 dark:text-green-400">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {isUnverified && !q.isEditing && (
                      <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => markVerified(actualIndex)}>
                        Verify
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => toggleEdit(actualIndex)}>
                      <Edit2 className="w-3.5 h-3.5 mr-1" />
                      {q.isEditing ? "Close" : "Edit"}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-4 sm:p-6">
                  {q.isEditing ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Question Text</Label>
                        <Input
                          value={q.parsed.text}
                          onChange={(e) => updateQuestion(actualIndex, "text", e.target.value)}
                        />
                      </div>

                      <div className="grid gap-3">
                        <Label>Options</Label>
                        {q.parsed.options?.map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <span className="font-medium w-6 shrink-0">
                              {opt.label || String.fromCharCode(65 + optIdx)}.
                            </span>
                            <Input
                              value={opt.text}
                              onChange={(e) => updateOption(actualIndex, optIdx, e.target.value)}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Correct Answer (Label, e.g. A/B/C/D)</Label>
                          <Input
                            value={q.parsed.correctAnswer || ""}
                            onChange={(e) =>
                              updateQuestion(actualIndex, "correctAnswer", e.target.value.toUpperCase())
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Section / Subject</Label>
                          <Input
                            value={q.parsed.section || ""}
                            onChange={(e) => updateQuestion(actualIndex, "section", e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-base font-medium whitespace-pre-wrap mb-4">
                        {q.parsed.text}
                      </div>
                      <div className="space-y-2">
                        {q.parsed.options?.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className={`p-3 rounded-md border text-sm ${
                              q.parsed.correctAnswer === opt.label
                                ? "bg-green-50 border-green-300 dark:bg-green-900/20 dark:border-green-800"
                                : "bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800"
                            }`}
                          >
                            <span className="font-semibold mr-2">
                              {opt.label || String.fromCharCode(65 + optIdx)}.
                            </span>
                            <span>{opt.text}</span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                          {q.parsed.section || "General"}
                        </span>
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                          Answer: {q.parsed.correctAnswer || "Not set"}
                        </span>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}

          {displayedQuestions.length === 0 && (
            <div className="text-center p-12 bg-white dark:bg-slate-900 rounded-xl border-2 border-dashed">
              <h3 className="text-lg font-medium">All caught up!</h3>
              <p className="text-slate-500 mt-1 text-sm">No questions match this filter.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
