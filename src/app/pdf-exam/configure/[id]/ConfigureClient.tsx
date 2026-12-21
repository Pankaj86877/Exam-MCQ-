"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, Play } from "lucide-react";

export default function ConfigureClient({ test }: { test: any }) {
  const router = useRouter();
  
  // Note: For MVP, the backend mock test engine hardcodes a 60 min timer for all tests.
  // In a future update, we would save these settings to the Test model.
  const [duration, setDuration] = useState(60);
  const [marksPerQuestion, setMarksPerQuestion] = useState(1);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  
  const handleStartExam = () => {
    // Instead of creating a separate CBT for PDF Exams, 
    // we reuse the heavily-tested core BankPrepAI Mock Test engine!
    // The Test and Question records have already been created in the database.
    router.push(`/tests/${test.id}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-6 h-16 flex items-center justify-between border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shrink-0">
        <Link href="/dashboard" className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
          BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
        </Link>
      </header>

      <main className="flex-1 p-8 flex items-center justify-center">
        <Card className="w-full max-w-lg border-2 shadow-sm">
          <CardHeader className="text-center pb-6 border-b bg-slate-50/50 dark:bg-slate-900/50">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 dark:bg-blue-900/30 dark:text-blue-400">
              <Settings className="w-6 h-6" />
            </div>
            <CardTitle className="text-2xl">Configure Exam</CardTitle>
            <CardDescription>{test.title}</CardDescription>
          </CardHeader>
          <CardContent className="p-8 space-y-6">
            <div className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500 font-medium">Total Questions</span>
              <span className="text-xl font-bold">{test.testQuestions.length}</span>
            </div>
            
            <div className="space-y-3">
              <Label>Duration (Minutes)</Label>
              <Input 
                type="number" 
                value={duration} 
                onChange={(e) => setDuration(Number(e.target.value))} 
              />
              <p className="text-xs text-muted-foreground">The test will automatically submit when time expires.</p>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <Label>Marks per Question</Label>
                <Input 
                  type="number" 
                  step="0.5"
                  value={marksPerQuestion} 
                  onChange={(e) => setMarksPerQuestion(Number(e.target.value))} 
                />
              </div>
              <div className="space-y-3">
                <Label>Negative Marking</Label>
                <Input 
                  type="number" 
                  step="0.25"
                  value={negativeMarking} 
                  onChange={(e) => setNegativeMarking(Number(e.target.value))} 
                />
              </div>
            </div>

            <Button onClick={handleStartExam} className="w-full mt-6" size="lg">
              <Play className="w-4 h-4 mr-2" />
              Start Mock Test
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
