import Link from "next/link";
import prisma from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function MockTestsPage() {
  const viewer = await getCurrentViewer();
  let tests: Array<{
    id: string;
    title: string;
    exam: { name: string };
    _count: { testQuestions: number };
  }> = [];
  let dbError = false;
  try {
    tests = await prisma.test.findMany({
      where: {
        status: "PUBLISHED",
        isPublic: true,
      },
      include: {
        exam: true,
        _count: { select: { testQuestions: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  } catch (err) {
    console.error("Mock tests DB error:", err);
    dbError = true;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 sm:py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Public Mock Tests</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Practice ready-made tests or upload your own question paper PDF, DOC, or image.
            </p>
          </div>
          <Link href="/pdf-exam" className={buttonVariants()}>
            Upload Question Paper
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tests.map((test) => (
            <Card key={test.id} className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-lg line-clamp-2">{test.title}</CardTitle>
                <CardDescription>
                  {test.exam.name} • {test._count.testQuestions} questions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link
                  href={`/pdf-exam/configure/${test.id}`}
                  className={buttonVariants({ className: "w-full" })}
                >
                  Configure & Start
                </Link>
              </CardContent>
            </Card>
          ))}
          {tests.length === 0 && (
            <div className="col-span-full p-8 text-center border border-dashed rounded-xl text-slate-500">
              {dbError
                ? "Could not load mock tests right now. Please make sure the database schema is synced and try again."
                : "No public mock tests available yet. Upload a question paper to get started."}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
