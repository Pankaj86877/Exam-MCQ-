import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SampleQuestionCard from "@/components/SampleQuestionCard";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentViewer } from "@/lib/viewer";
import { FileUp, Shuffle, CheckSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const viewer = await getCurrentViewer();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950 overflow-x-hidden">
      <SiteHeader
        isAuthenticated={viewer.kind === "user"}
        userName={viewer.name}
      />

      <main className="flex-1">
        <section className="w-full py-12 md:py-20 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
          <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Turn Any Question Paper Into a Real Online Exam
            </h1>
            <p className="mx-auto max-w-2xl text-slate-600 dark:text-slate-400 text-base sm:text-lg">
              Upload your SSC, IBPS, SBI, or Railways question paper (PDF, DOC, DOCX, or image). Review extracted questions and answer keys, then practice with timer, shuffle, negative marking, and question-by-question review.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link href="/pdf-exam" className={buttonVariants({ size: "lg" })}>
                Upload Question Paper
              </Link>
              <Link
                href="/mock-tests"
                className={buttonVariants({ size: "lg", variant: "outline" })}
              >
                Browse Mock Tests
              </Link>
            </div>

            <div className="pt-8">
              <SampleQuestionCard />
            </div>
          </div>
        </section>

        <section className="w-full py-12 md:py-16 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-5xl mx-auto px-4">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center space-y-3 text-center p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full text-blue-600 dark:text-blue-400">
                  <FileUp className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold">Two-Column & Answer Key Parsing</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Reads single- and two-column question papers in proper question order, detects answer-key pages, and warns about numbering gaps before you start.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-3 text-center p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full text-blue-600 dark:text-blue-400">
                  <Shuffle className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold">Shuffle & Negative Marking</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Shuffle both question order and option order on every attempt. Choose 0, -0.25, -0.5, or custom negative marking before starting.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-3 text-center p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 sm:col-span-2 lg:col-span-1">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-full text-blue-600 dark:text-blue-400">
                  <CheckSquare className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold">Private Uploads & Instant Review</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Uploaded papers stay private to your browser or account. Review every question after submit with your answer, correct answer, and marks earned.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
            © 2026 Sarkari Exam Practice. Independent practice tool — not affiliated with SSC, IBPS, SBI, or RBI.
          </p>
          <nav className="flex gap-6">
            <Link className="text-xs text-slate-600 hover:underline underline-offset-4 whitespace-nowrap" href="/terms">
              Terms of Service
            </Link>
            <Link className="text-xs text-slate-600 hover:underline underline-offset-4 whitespace-nowrap" href="/privacy">
              Privacy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
