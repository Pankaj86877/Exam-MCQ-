import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import prisma from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  // Fetch tests available in the system
  const availableTests = await prisma.test.findMany({
    where: { status: "PUBLISHED" },
    include: { exam: true },
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="px-4 lg:px-6 h-16 flex items-center border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <Link className="flex items-center justify-center" href="/">
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-slate-100">
            BankPrep<span className="text-blue-600 dark:text-blue-500">AI</span>
          </span>
        </Link>
        <div className="ml-auto flex gap-6 items-center">
          <Link href="/pdf-exam" className="text-sm font-medium hover:text-blue-600 transition-colors flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-file-text"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>
            PDF Exam
          </Link>
          <span className="flex items-center text-sm font-medium">
            Welcome, {session.user?.name}
          </span>
          <Link href="/api/auth/signout" className={buttonVariants({ variant: "outline" })}>
            Log Out
          </Link>
        </div>
      </header>
      <main className="flex-1 p-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <h1 className="text-3xl font-bold tracking-tight">Your Dashboard</h1>
          
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-xl border bg-card text-card-foreground shadow">
              <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                <h3 className="tracking-tight text-sm font-medium">Tests Attempted</h3>
              </div>
              <div className="p-6 pt-0">
                <div className="text-2xl font-bold">0</div>
              </div>
            </div>
            
            <div className="rounded-xl border bg-card text-card-foreground shadow">
              <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                <h3 className="tracking-tight text-sm font-medium">Average Score</h3>
              </div>
              <div className="p-6 pt-0">
                <div className="text-2xl font-bold">0%</div>
              </div>
            </div>
            
            <div className="rounded-xl border bg-card text-card-foreground shadow">
              <div className="p-6 flex flex-row items-center justify-between space-y-0 pb-2">
                <h3 className="tracking-tight text-sm font-medium">AI Readiness Score</h3>
              </div>
              <div className="p-6 pt-0">
                <div className="text-2xl font-bold">N/A</div>
              </div>
            </div>
          </div>
          
          <div className="mt-8 space-y-4">
            <h2 className="text-2xl font-semibold tracking-tight">Available Mock Tests</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {availableTests.map((test) => (
                <div key={test.id} className="rounded-xl border bg-card text-card-foreground shadow p-6 flex flex-col justify-between h-40">
                  <div>
                    <h3 className="text-lg font-semibold line-clamp-2">{test.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{test.exam.name}</p>
                  </div>
                  <Link href={`/tests/${test.id}`} className={buttonVariants({ className: "w-full" })}>
                    Start Practice
                  </Link>
                </div>
              ))}
              {availableTests.length === 0 && (
                <div className="col-span-full p-8 text-center border border-dashed rounded-xl">
                  <p className="text-muted-foreground">No mock tests available yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
