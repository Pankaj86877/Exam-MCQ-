import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import DeleteTestButton from "@/components/DeleteTestButton";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err) {
    console.warn("Dashboard session check failed:", err);
  }
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;

  const [myTests, publicTests, attempts] = await Promise.all([
    prisma.test.findMany({
      where: {
        status: "PUBLISHED",
        isPublic: false,
        ownerUserId: userId,
      },
      include: {
        exam: true,
        _count: { select: { testQuestions: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.test.findMany({
      where: {
        status: "PUBLISHED",
        isPublic: true,
      },
      include: {
        exam: true,
        _count: { select: { testQuestions: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.testAttempt.findMany({
      where: { userId },
      include: { test: true },
      orderBy: { startTime: "desc" },
      take: 20,
    }),
  ]);

  const testsAttempted = attempts.length;
  const percentages = attempts.map((a) => {
    const maxScore = (a.totalQuestions || 0) * (a.marksPerQuestion || 1);
    return maxScore > 0 ? ((a.finalScore ?? 0) / maxScore) * 100 : 0;
  });
  const avgScore =
    percentages.length > 0
      ? `${(percentages.reduce((s, v) => s + v, 0) / percentages.length).toFixed(1)}%`
      : "—";
  const bestScore =
    percentages.length > 0 ? `${Math.max(...percentages).toFixed(1)}%` : "—";

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <SiteHeader isAuthenticated={true} userName={session.user.name || "Student"} />

      <main className="flex-1 px-4 py-6 sm:p-8">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
              <p className="text-sm text-muted-foreground mt-1">
                Namaste, {session.user.name || "Student"}
              </p>
            </div>
            <Link href="/pdf-exam" className={buttonVariants()}>
              PDF upload karo
            </Link>
          </div>

          {/* Live Stats */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <Card className="nk-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Tests Attempted
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold" data-testid="stat-attempted">
                  {testsAttempted}
                </div>
              </CardContent>
            </Card>

            <Card className="nk-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Average Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold nk-gradient-text" data-testid="stat-average">
                  {avgScore}
                </div>
              </CardContent>
            </Card>

            <Card className="nk-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Best Score
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold" data-testid="stat-best">
                  {bestScore}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Tests / Attempts */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Recent Tests</h2>
            {attempts.length === 0 ? (
              <div className="p-8 text-center nk-card border-dashed text-muted-foreground text-sm">
                Abhi tak koi test submit nahi hua hai. Mock test do ya PDF upload karo.
              </div>
            ) : (
              <div className="space-y-3">
                {attempts.map((attempt) => {
                  const maxScore = (attempt.totalQuestions || 0) * (attempt.marksPerQuestion || 1);
                  return (
                    <div
                      key={attempt.id}
                      className="nk-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <h3 className="font-semibold truncate">{attempt.test.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Score: <strong className="text-foreground">{attempt.finalScore ?? 0} / {maxScore}</strong>
                          {" • "}Accuracy: {attempt.accuracy?.toFixed(1) ?? "0.0"}%
                          {" • "}+{attempt.marksPerQuestion} / -{attempt.negativeMarking}
                        </p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Link
                          href={`/tests/${attempt.testId}/results/${attempt.id}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          Result dekho
                        </Link>
                        <Link
                          href={`/pdf-exam/configure/${attempt.testId}`}
                          className={buttonVariants({ size: "sm" })}
                        >
                          Phir se do
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* My Private Uploaded Papers */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Mere Uploaded Papers</h2>
            {myTests.length === 0 ? (
              <div className="p-8 text-center nk-card border-dashed text-muted-foreground text-sm">
                Abhi koi paper upload nahi kiya. Aapke uploaded papers private rehte hain.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {myTests.map((test) => (
                  <Card key={test.id} className="nk-card flex flex-col justify-between">
                    <CardHeader>
                      <CardTitle className="text-base line-clamp-2">{test.title}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {test._count.testQuestions} sawal • Private
                      </p>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                      <Link
                        href={`/pdf-exam/configure/${test.id}`}
                        className={buttonVariants({ size: "sm", className: "flex-1" })}
                      >
                        Test shuru karo
                      </Link>
                      <DeleteTestButton testId={test.id} title={test.title} />
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Public Mock Tests */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Mock Tests</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {publicTests.map((test) => (
                <Card key={test.id} className="nk-card flex flex-col justify-between">
                  <CardHeader>
                    <CardTitle className="text-base line-clamp-2">{test.title}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {test.exam.name} • {test._count.testQuestions} sawal
                    </p>
                  </CardHeader>
                  <CardContent>
                    <Link
                      href={`/pdf-exam/configure/${test.id}`}
                      className={buttonVariants({ size: "sm", className: "w-full" })}
                    >
                      Test shuru karo
                    </Link>
                  </CardContent>
                </Card>
              ))}
              {publicTests.length === 0 && (
                <div className="col-span-full p-8 text-center nk-card border-dashed text-muted-foreground text-sm">
                  Abhi koi public mock test nahi hai.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
