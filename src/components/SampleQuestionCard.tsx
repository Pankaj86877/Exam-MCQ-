"use client";

import { useState } from "react";
import { CheckCircle2, XCircle, RotateCcw } from "lucide-react";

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
    <div className="max-w-2xl mx-auto nk-card p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-accent text-accent-foreground">
          Sample Sawal Try Karo
        </span>
        <span className="text-xs font-medium text-muted-foreground">
          +1 sahi • -0.25 galat
        </span>
      </div>

      <h3 className="text-lg sm:text-xl font-bold text-foreground leading-snug">
        What is the SI unit of force?
      </h3>

      <div className="space-y-2.5">
        {SAMPLE_OPTIONS.map((opt) => {
          const isPicked = selected === opt.id;
          const isCorrect = opt.id === correctId;
          let rowClass =
            "border-border bg-card hover:bg-muted/70 text-foreground";
          if (selected) {
            if (isCorrect) {
              rowClass =
                "border-[#00a86b] bg-emerald-50 dark:bg-emerald-950/30 text-foreground";
            } else if (isPicked && !isCorrect) {
              rowClass =
                "border-red-500 bg-red-50 dark:bg-red-950/30 text-foreground";
            }
          }

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelected(opt.id)}
              className={`w-full min-h-[52px] text-left px-4 py-3 rounded-xl border-2 flex items-center justify-between gap-3 transition-colors ${rowClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-sm font-bold shrink-0">
                  {opt.label}
                </span>
                <span className="text-sm sm:text-base font-medium">{opt.text}</span>
              </span>
              {selected && isCorrect && (
                <CheckCircle2 className="w-5 h-5 text-[#00a86b] shrink-0" />
              )}
              {selected && isPicked && !isCorrect && (
                <XCircle className="w-5 h-5 text-red-600 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className={selected === correctId ? "text-[#008a58] dark:text-emerald-400 font-medium" : "text-red-600 dark:text-red-400 font-medium"}>
            {selected === correctId
              ? "Bilkul sahi! +1 mark — Newton (N) force ki SI unit hai."
              : "Galat jawab (-0.25 mark). Sahi jawab hai: D. Newton."}
          </span>
          <button
            type="button"
            onClick={() => setSelected(null)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Phir try karo
          </button>
        </div>
      )}
    </div>
  );
}
