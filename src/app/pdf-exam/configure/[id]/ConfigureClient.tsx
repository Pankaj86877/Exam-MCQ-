"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, Play, Shuffle } from "lucide-react";

const NEGATIVE_OPTIONS = [
  { label: "0 (No penalty)", value: 0 },
  { label: "-0.25", value: 0.25 },
  { label: "-0.5", value: 0.5 },
  { label: "-1", value: 1 },
];

export default function ConfigureClient({
  isAuthenticated,
  userName,
  test,
}: {
  isAuthenticated: boolean;
  userName: string;
  test: {
    id: string;
    title: string;
    questionCount: number;
    durationMinutes: number;
    marksPerQuestion: number;
    negativeMarking: number;
    isOwner: boolean;
  };
}) {
  const router = useRouter();
  const [duration, setDuration] = useState(test.durationMinutes || 60);
  const [marksPerQuestion, setMarksPerQuestion] = useState(test.marksPerQuestion || 1);
  const [negativeMarking, setNegativeMarking] = useState(
    typeof test.negativeMarking === "number" ? test.negativeMarking : 0.25
  );
  const [shuffleQuestions, setShuffleQuestions] = useState(true); // ON by default
  const [starting, setStarting] = useState(false);

  const handleStartExam = async () => {
    setStarting(true);
    if (test.isOwner) {
      await fetch(`/api/tests/${test.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          durationMinutes: Math.max(1, Number(duration) || 60),
          marksPerQuestion: Math.max(0.25, Number(marksPerQuestion) || 1),
          negativeMarking: Math.max(0, Number(negativeMarking) || 0),
        }),
      }).catch(() => {});
    }

    const params = new URLSearchParams({
      shuffle: shuffleQuestions ? "1" : "0",
      dur: String(Math.max(1, Number(duration) || 60)),
      marks: String(Math.max(0.25, Number(marksPerQuestion) || 1)),
      neg: String(Math.max(0, Number(negativeMarking) || 0)),
    });
    router.push(`/tests/${test.id}?${params.toString()}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <SiteHeader isAuthenticated={isAuthenticated} userName={userName} />

      <main className="flex-1 px-4 py-8 sm:py-12 flex items-center justify-center">
        <Card className="w-full max-w-lg nk-card shadow-sm">
          <CardHeader className="text-center pb-5 border-b border-border">
            <div className="w-12 h-12 rounded-xl bg-accent text-accent-foreground flex items-center justify-center mx-auto mb-3">
              <Settings className="w-6 h-6" />
            </div>
            <CardTitle className="text-2xl">Test Setup</CardTitle>
            <CardDescription className="break-words">{test.title}</CardDescription>
          </CardHeader>

          <CardContent className="p-5 sm:p-7 space-y-6">
            <div className="flex justify-between items-center py-3 border-b border-border">
              <span className="text-muted-foreground font-medium text-sm">
                Kul sawal (Total Questions)
              </span>
              <span className="text-xl font-bold">{test.questionCount}</span>
            </div>

            {/* Shuffle Toggle (ON by default) */}
            <label className="flex items-start justify-between gap-4 p-4 rounded-xl border border-border bg-secondary/40 cursor-pointer hover:border-primary transition-colors">
              <div className="flex items-start gap-3">
                <Shuffle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">Sawal &amp; options random karo</div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Har attempt mein sawal aur options ka order badal jayega.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={shuffleQuestions}
                onChange={(e) => setShuffleQuestions(e.target.checked)}
                className="w-5 h-5 mt-0.5 accent-[#0070f3] shrink-0"
              />
            </label>

            {/* Duration & Marks */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="duration">Time (Minutes)</Label>
                <Input
                  id="duration"
                  type="number"
                  min={1}
                  max={300}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="marks">Sahi sawal ke marks</Label>
                <Input
                  id="marks"
                  type="number"
                  min={0.25}
                  step="0.25"
                  value={marksPerQuestion}
                  onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
                />
              </div>
            </div>

            {/* Negative Marking */}
            <div className="space-y-2">
              <Label htmlFor="negative">Negative Marking (galat jawab par)</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {NEGATIVE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNegativeMarking(opt.value)}
                    className={`px-2 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                      negativeMarking === opt.value
                        ? "border-[#0070f3] bg-accent text-accent-foreground"
                        : "border-border bg-card hover:bg-muted"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <Input
                id="negative"
                type="number"
                min={0}
                step="0.25"
                value={negativeMarking}
                onChange={(e) => setNegativeMarking(Math.max(0, Number(e.target.value)))}
                className="mt-2"
              />
            </div>

            {/* Marking Scheme Summary */}
            <div className="p-3.5 rounded-xl bg-secondary border border-border text-xs sm:text-sm text-center font-medium">
              <span className="text-[#008a58] dark:text-emerald-400">+{marksPerQuestion} sahi</span>
              {" • "}
              <span className="text-red-600 dark:text-red-400">
                {negativeMarking > 0 ? `-${negativeMarking}` : "0"} galat
              </span>
              {" • "}
              <span className="text-muted-foreground">0 chhoda hua</span>
            </div>

            <Button onClick={handleStartExam} disabled={starting} className="w-full" size="lg">
              <Play className="w-4 h-4" />
              {starting ? "Shuru ho raha..." : "Test shuru karo"}
            </Button>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
