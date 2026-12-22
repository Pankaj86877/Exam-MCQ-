import Link from "next/link";
import prisma from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentViewer } from "@/lib/viewer";
import { formatSafeServerError } from "@/lib/error-message";
import { buttonVariants } from "@/components/ui/button";
import { FileUp, Play } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function MockTestsPage() {
  const viewer = await getCurrentViewer();
  let tests: Array<{
    id: string;
    title: string;
    exam: { name: string };
    _count: { testQuestions: number };
  }> = [];
  let dbErrorMessage: string | null = null;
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
    dbErrorMessage = formatSafeServerError(
      err,
      "Mock tests abhi load nahi ho paaye. Thodi der baad try karo."
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 sm:py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Mock Tests</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">
              Ready-made mock test do ya apna PDF paper upload karo.
            </p>
          </div>
          <Link href="/pdf-exam" className={buttonVariants()}>
            <FileUp className="w-4 h-4" />
            PDF upload karo
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tests.map((test) => (
            <div key={test.id} className="nk-card p-5 flex flex-col justify-between gap-4">
              <div>
                <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-accent text-accent-foreground mb-2">
                  {test.exam.name}
                </span>
                <h2 className="text-base sm:text-lg font-bold line-clamp-2">{test.title}</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  {test._count.testQuestions} sawal
                </p>
              </div>
              <Link
                href={`/pdf-exam/configure/${test.id}`}
                className={buttonVariants({ className: "w-full" })}
              >
                <Play className="w-4 h-4" />
                Test shuru karo
              </Link>
            </div>
          ))}
          {tests.length === 0 && (
            <div className="col-span-full p-8 text-center nk-card border-dashed text-muted-foreground text-sm">
              {dbErrorMessage
                ? dbErrorMessage
                : "Abhi koi public mock test nahi hai. Apna paper upload karke test banao."}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
