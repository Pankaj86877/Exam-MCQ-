"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, ChevronRight, Edit2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ReviewClient({ document }: { document: any }) {
  const router = useRouter();
  const [questions, setQuestions] = useState(
    document.questions.map((q: any) => ({
      ...q,
      parsed: JSON.parse(q.parsedJson || "{}"),
      isEditing: false
    }))
  );
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [filterUnverified, setFilterUnverified] = useState(false);

  const toggleEdit = (index: number) => {
    const newQuestions = [...questions];
    newQuestions[index].isEditing = !newQuestions[index].isEditing;
    setQuestions(newQuestions);
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const newQuestions = [...questions];
    newQuestions[index].parsed = { ...newQuestions[index].parsed, [field]: value };
    // Automatically verify when edited
    newQuestions[index].status = "VERIFIED";
    setQuestions(newQuestions);
  };

  const updateOption = (qIndex: number, optIndex: number, text: string) => {
    const newQuestions = [...questions];
    newQuestions[qIndex].parsed.options[optIndex].text = text;
    newQuestions[qIndex].status = "VERIFIED";
    setQuestions(newQuestions);
  };

  const markVerified = (index: number) => {
    const newQuestions = [...questions];
    newQuestions[index].status = "VERIFIED";
    setQuestions(newQuestions);
  };

  const handleFinalize = async () => {
    setIsFinalizing(true);
    
    try {
      const response = await fetch(`/api/pdf-exam/finalize/${document.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questions: questions.map((q: any) => ({
            id: q.id,
            parsedData: q.parsed
          }))
        })
      });

      if (response.ok) {
        const data = await response.json();
        // Redirect to configuration page before starting exam
        router.push(`/pdf-exam/configure/${data.testId}`);
      } else {
        alert("Failed to finalize exam. Please check all questions.");
        setIsFinalizing(false);
      }
    } catch (err) {
      console.error(err);
      setIsFinalizing(false);
    }
  };

  const displayedQuestions = filterUnverified 
    ? questions.filter((q: any) => q.status === "UNVERIFIED" || (q.confidence && q.confidence < 0.8))
    : questions;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-6 h-16 flex items-center justify-between border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shrink-0 sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
          </Link>
          <ChevronRight className="w-4 h-4 text-slate-400" />
          <span className="text-sm font-medium">Review Extraction</span>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => setFilterUnverified(!filterUnverified)}>
            {filterUnverified ? "Show All" : "Show Unverified Only"}
          </Button>
          <Button onClick={handleFinalize} disabled={isFinalizing}>
            {isFinalizing ? "Finalizing..." : "Save & Configure Exam"}
          </Button>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-5xl mx-auto w-full">
        <div className="mb-6 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold">{document.fileName}</h1>
            <p className="text-muted-foreground mt-1">
              Extracted {questions.length} questions. Please review them for accuracy.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {displayedQuestions.map((q: any, index: number) => {
            const isUnverified = q.status === "UNVERIFIED" || (q.confidence && q.confidence < 0.8);
            
            return (
              <Card key={q.id} className={`border-2 ${isUnverified ? "border-amber-400 dark:border-amber-700 shadow-sm" : "border-slate-200 dark:border-slate-800"}`}>
                <CardHeader className="py-4 border-b bg-slate-50/50 dark:bg-slate-900/50 flex flex-row items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-lg">Question {q.parsed.questionNumber || index + 1}</CardTitle>
                    {isUnverified ? (
                      <span className="flex items-center text-xs font-medium text-amber-700 bg-amber-100 px-2 py-1 rounded-full dark:bg-amber-900/40 dark:text-amber-400">
                        <AlertCircle className="w-3 h-3 mr-1" /> Needs Review
                      </span>
                    ) : (
                      <span className="flex items-center text-xs font-medium text-green-700 bg-green-100 px-2 py-1 rounded-full dark:bg-green-900/40 dark:text-green-400">
                        <CheckCircle2 className="w-3 h-3 mr-1" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {isUnverified && !q.isEditing && (
                      <Button size="sm" variant="outline" className="h-8" onClick={() => markVerified(index)}>
                        Mark Verified
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-8" onClick={() => toggleEdit(index)}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      {q.isEditing ? "Close Editor" : "Edit"}
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent className="p-6">
                  {q.isEditing ? (
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Question Text</Label>
                        <Input 
                          value={q.parsed.text} 
                          onChange={(e) => updateQuestion(index, "text", e.target.value)} 
                        />
                      </div>
                      
                      <div className="grid gap-3">
                        <Label>Options</Label>
                        {q.parsed.options?.map((opt: any, optIdx: number) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <span className="font-medium w-6">{opt.label || String.fromCharCode(65 + optIdx)}.</span>
                            <Input 
                              value={opt.text} 
                              onChange={(e) => updateOption(index, optIdx, e.target.value)} 
                            />
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Correct Answer (Label)</Label>
                          <Input 
                            value={q.parsed.correctAnswer || ""} 
                            onChange={(e) => updateQuestion(index, "correctAnswer", e.target.value)} 
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Section / Subject</Label>
                          <Input 
                            value={q.parsed.section || ""} 
                            onChange={(e) => updateQuestion(index, "section", e.target.value)} 
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="text-lg font-medium whitespace-pre-wrap mb-4">
                        {q.parsed.text}
                      </div>
                      <div className="space-y-2">
                        {q.parsed.options?.map((opt: any, optIdx: number) => (
                          <div key={optIdx} className={`p-3 rounded-md border ${q.parsed.correctAnswer === opt.label ? "bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800" : "bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800"}`}>
                            <span className="font-semibold mr-2">{opt.label || String.fromCharCode(65 + optIdx)}.</span>
                            <span>{opt.text}</span>
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-6 flex items-center gap-4 text-sm text-slate-500">
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                          {q.parsed.section} • {q.parsed.topic}
                        </span>
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                          Difficulty: {q.parsed.difficulty}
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
              <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100">All caught up!</h3>
              <p className="text-slate-500 dark:text-slate-400 mt-1">There are no questions matching your filter.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
