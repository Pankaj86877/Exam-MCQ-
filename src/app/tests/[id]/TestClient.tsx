"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function TestClient({ test }: { test: any }) {
  const router = useRouter();
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(60 * 60); // 60 minutes for this mock
  const [isSubmitting, setIsSubmitting] = useState(false);

  const questions = test.testQuestions.map((tq: any) => tq.question);
  const currentQuestion = questions[currentQuestionIndex];

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit(); // Auto-submit when time is up
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleOptionSelect = (optionId: string) => {
    setAnswers({
      ...answers,
      [currentQuestion.id]: optionId,
    });
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    
    try {
      const response = await fetch(`/api/tests/${test.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });

      if (response.ok) {
        const data = await response.json();
        router.push(`/tests/${test.id}/results/${data.attemptId}`);
      } else {
        alert("Failed to submit test. Please try again.");
        setIsSubmitting(false);
      }
    } catch (err) {
      console.error("Submission error:", err);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-100 dark:bg-slate-900">
      {/* Header */}
      <header className="px-6 h-16 flex items-center justify-between border-b bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shrink-0 shadow-sm">
        <h1 className="font-bold text-lg">{test.title}</h1>
        <div className="flex items-center gap-4">
          <div className="font-mono text-xl font-semibold px-4 py-1 bg-slate-100 dark:bg-slate-800 rounded-md">
            {formatTime(timeLeft)}
          </div>
          <Button variant="destructive" onClick={handleSubmit} disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Test"}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left pane: Question area */}
        <main className="flex-1 flex flex-col p-6 overflow-y-auto">
          <Card className="flex-1 shadow-sm border-slate-200 dark:border-slate-800">
            <CardContent className="p-8 h-full flex flex-col">
              <div className="mb-6 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-500">
                  Question {currentQuestionIndex + 1} of {questions.length}
                </span>
                <span className="text-xs font-semibold px-2 py-1 bg-blue-100 text-blue-700 rounded-full dark:bg-blue-900/30 dark:text-blue-400">
                  {currentQuestion.subject} - {currentQuestion.topic}
                </span>
              </div>
              
              <div className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-8 whitespace-pre-wrap">
                {currentQuestion.text}
              </div>

              <div className="space-y-3 mt-auto">
                {currentQuestion.options.map((option: any, idx: number) => {
                  const isSelected = answers[currentQuestion.id] === option.id;
                  const label = String.fromCharCode(65 + idx); // A, B, C, D...
                  
                  return (
                    <button
                      key={option.id}
                      onClick={() => handleOptionSelect(option.id)}
                      className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center ${
                        isSelected
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-500"
                          : "border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <span className={`flex items-center justify-center w-8 h-8 rounded-full mr-4 text-sm font-bold ${
                        isSelected 
                          ? "bg-blue-600 text-white" 
                          : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                      }`}>
                        {label}
                      </span>
                      <span className={isSelected ? "font-medium text-blue-900 dark:text-blue-100" : "text-slate-700 dark:text-slate-300"}>
                        {option.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Navigation */}
          <div className="mt-6 flex justify-between">
            <Button
              variant="outline"
              size="lg"
              onClick={handlePrev}
              disabled={currentQuestionIndex === 0}
            >
              Previous
            </Button>
            <Button
              size="lg"
              onClick={handleNext}
              disabled={currentQuestionIndex === questions.length - 1}
            >
              Next
            </Button>
          </div>
        </main>

        {/* Right pane: Question Palette */}
        <aside className="w-80 bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col">
          <h2 className="font-semibold mb-4 text-slate-700 dark:text-slate-300">Question Palette</h2>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q: any, idx: number) => {
              const isAnswered = !!answers[q.id];
              const isCurrent = idx === currentQuestionIndex;
              
              let btnClass = "border border-slate-300 text-slate-700 bg-white hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300";
              if (isCurrent) {
                btnClass = "ring-2 ring-blue-600 ring-offset-1 dark:ring-offset-slate-950 bg-white";
              }
              if (isAnswered) {
                btnClass = "bg-green-500 text-white border-green-600 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700";
              }
              
              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={`w-10 h-10 rounded-md flex items-center justify-center font-medium text-sm transition-all ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
          
          <div className="mt-auto space-y-3 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <div className="w-4 h-4 rounded-full bg-green-500"></div>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <div className="w-4 h-4 rounded-full border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900"></div>
              <span>Not Answered</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
