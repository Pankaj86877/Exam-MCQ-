import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <Link className="flex items-center justify-center" href="#">
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
          </span>
        </Link>
        <nav className="ml-auto flex gap-4 sm:gap-6">
          <Link className="text-sm font-medium hover:underline underline-offset-4" href="#">
            Exams
          </Link>
          <Link className="text-sm font-medium hover:underline underline-offset-4" href="#">
            Mock Tests
          </Link>
          <Link className="text-sm font-medium hover:underline underline-offset-4" href="#">
            Study Material
          </Link>
        </nav>
        <div className="ml-6 flex gap-4">
          <Link href="/login" className={buttonVariants({ variant: "outline" })}>
            Log In
          </Link>
          <Link href="/signup" className={buttonVariants()}>
            Sign Up
          </Link>
        </div>
      </header>
      <main className="flex-1">
        <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 bg-white dark:bg-slate-900">
          <div className="container px-4 md:px-6 mx-auto text-center">
            <div className="flex flex-col items-center space-y-4">
              <div className="space-y-2">
                <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl/none max-w-4xl mx-auto">
                  Master Your Banking Exams with AI-Powered Preparation
                </h1>
                <p className="mx-auto max-w-[700px] text-slate-500 md:text-xl dark:text-slate-400 mt-6">
                  Practice with historically accurate, AI-generated questions for IBPS PO, SBI Clerk, and RBI Grade B. Get personalized analytics to conquer your weak areas.
                </p>
              </div>
              <div className="space-x-4 mt-8">
                <Link href="/signup" className={buttonVariants({ size: "lg" })}>
                  Start Practicing Now
                </Link>
                <Link href="/exams/ibps-po" className={buttonVariants({ size: "lg", variant: "outline" })}>
                  View IBPS PO Structure
                </Link>
              </div>
            </div>
          </div>
        </section>
        
        <section className="w-full py-12 md:py-24 lg:py-32 bg-slate-50 dark:bg-slate-950">
          <div className="container px-4 md:px-6 mx-auto">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                  <svg className=" w-10 h-10 text-blue-600 dark:text-blue-500" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
                </div>
                <h2 className="text-xl font-bold">Evidence-Based Questions</h2>
                <p className="text-slate-500 dark:text-slate-400">
                  Questions generated from historically observed patterns and frequently tested topics, rigorously validated.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                  <svg className=" w-10 h-10 text-blue-600 dark:text-blue-500" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                </div>
                <h2 className="text-xl font-bold">Full-Length Mock Tests</h2>
                <p className="text-slate-500 dark:text-slate-400">
                  Experience a real computer-based testing interface with sectional timing, negative marking, and exact blueprints.
                </p>
              </div>
              <div className="flex flex-col items-center space-y-4 text-center">
                <div className="p-4 bg-blue-100 dark:bg-blue-900/20 rounded-full">
                  <svg className=" w-10 h-10 text-blue-600 dark:text-blue-500" fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                </div>
                <h2 className="text-xl font-bold">Deep Performance Analytics</h2>
                <p className="text-slate-500 dark:text-slate-400">
                  Identify your exact weak and strong areas. Get personalized practice recommendations to optimize your scores.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          © 2026 BankPrepAI. All rights reserved. Not affiliated with IBPS, SBI, or RBI.
        </p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link className="text-xs hover:underline underline-offset-4" href="#">
            Terms of Service
          </Link>
          <Link className="text-xs hover:underline underline-offset-4" href="#">
            Privacy
          </Link>
        </nav>
      </footer>
    </div>
  );
}
