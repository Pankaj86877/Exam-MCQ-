"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle2, XCircle } from "lucide-react";

const SAMPLE_OPTIONS = [
  { id: "a", label: "A", text: "Joule" },
  { id: "b", label: "B", text: "Watt" },
  { id: "c", label: "C", text: "Pascal" },
  { id: "d", label: "D", text: "Newton" },
];

export default function SampleQuestionCard() {
  const [selected, setSelected] = useState<string | null>(null);
  const correctId = "d";

  return (
    <Card className="max-w-xl mx-auto text-left border-2 shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
            Try a Sample Question
          </span>
          <span className="text-xs text-slate-500">General Science • +1 / -0.25</span>
        </div>
        <CardTitle className="text-lg pt-2">
          What is the SI unit of force?
        </CardTitle>
        <CardDescription>
          Click an option below to see instant feedback.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {SAMPLE_OPTIONS.map((opt) => {
          const isPicked = selected === opt.id;
          const isCorrect = opt.id === correctId;
          let style =
            "border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-slate-700";
          if (selected) {
            if (isCorrect) {
              style = "border-green-500 bg-green-50 dark:bg-green-950/30";
            } else if (isPicked && !isCorrect) {
              style = "border-red-500 bg-red-50 dark:bg-red-950/30";
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={`w-full text-left px-4 py-3 rounded-lg border-2 flex items-center justify-between gap-3 transition-colors ${style}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm font-bold shrink-0">
                  {opt.label}
                </span>
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {opt.text}
                </span>
              </div>
              {selected && isCorrect && (
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
              )}
              {selected && isPicked && !isCorrect && (
                <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              )}
            </button>
          );
        })}

        {selected && (
          <div className="pt-2 text-sm text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2">
            <span>
              {selected === correctId
                ? "Correct! +1 mark. Newton (N) is the SI unit of force."
                : "Incorrect (-0.25 mark). The correct answer is D. Newton."}
            </span>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
            >
              Reset
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
