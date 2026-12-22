"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminClient({ exams }: { exams: any[] }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [formData, setFormData] = useState({
    examStageId: exams[0]?.stages[0]?.id || "",
    subject: "Quant",
    topic: "Data Interpretation",
    count: 5,
  });

  const handleChange = (e: any) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("/api/admin/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`Successfully generated ${data.questions.length} questions!`);
      } else {
        setMessage(`Error: ${data.message || data.error}`);
      }
    } catch (err: any) {
      setMessage(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <Link className="flex items-center justify-center" href="/dashboard">
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            Sarkari Exam <span className="text-blue-600 dark:text-blue-500">Practice</span> Admin
          </span>
        </Link>
        <div className="ml-auto flex gap-4">
          <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="flex-1 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">AI Question Generator</h1>
            <p className="text-muted-foreground mt-2">
              Use the AI engine to generate highly accurate, evidence-based questions for the mock tests.
              Make sure you have added your OpenAI API key to the .env file.
            </p>
          </div>
          
          <Card>
            <CardHeader>
              <CardTitle>Generate Questions</CardTitle>
              <CardDescription>Configure the parameters for the AI generation prompt.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleGenerate} className="space-y-4">
                {message && (
                  <div className={`p-4 rounded-md ${message.includes("Error") ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"}`}>
                    {message}
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="examStageId">Target Exam Stage</Label>
                    <select
                      id="examStageId"
                      name="examStageId"
                      value={formData.examStageId}
                      onChange={handleChange}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {exams.map(exam => (
                        exam.stages.map((stage: any) => (
                          <option key={stage.id} value={stage.id}>
                            {exam.name} - {stage.name}
                          </option>
                        ))
                      ))}
                    </select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="subject">Subject</Label>
                    <select
                      id="subject"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="Quant">Quantitative Aptitude</option>
                      <option value="Reasoning">Reasoning Ability</option>
                      <option value="English">English Language</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="topic">Topic focus</Label>
                    <Input
                      id="topic"
                      name="topic"
                      placeholder="e.g. Data Interpretation, Puzzles..."
                      value={formData.topic}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="count">Number of Questions to Generate</Label>
                    <Input
                      id="count"
                      name="count"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.count}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full mt-4" disabled={loading}>
                  {loading ? "Generating..." : "Generate with AI"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
