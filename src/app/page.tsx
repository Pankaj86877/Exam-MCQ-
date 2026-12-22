import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import SampleQuestionCard from "@/components/SampleQuestionCard";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentViewer } from "@/lib/viewer";
import { Timer, Shuffle, CheckCircle2, FileUp, Play } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Home() {
  const viewer = await getCurrentViewer();

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground overflow-x-hidden">
      <SiteHeader
        isAuthenticated={viewer.kind === "user"}
        userName={viewer.name}
      />

      <main className="flex-1">
        {/* Hero */}
        <section className="w-full py-12 sm:py-20 bg-card border-b border-border">
          <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-border bg-secondary text-xs font-semibold text-foreground/80">
              <span className="w-2 h-2 rounded-full nk-gradient-bg" />
              Neepank • Sarkari Exam Practice
            </div>

            <h1 className="text-3xl sm:text-5xl md:text-[56px] font-bold tracking-tight leading-[1.12] text-foreground">
              Apna paper upload karo,{" "}
              <span className="nk-gradient-text">asli exam jaisa test do</span>
            </h1>

            <p className="mx-auto max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              SSC, IBPS, SBI ya Railways — apna PDF, DOC, DOCX ya photo question paper daalo aur turant timer ke saath online mock test do.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2 max-w-md sm:max-w-none mx-auto">
              <Link
                href="/pdf-exam"
                className={buttonVariants({ size: "lg", className: "w-full sm:w-auto px-7" })}
              >
                <FileUp className="w-5 h-5" />
                PDF upload karo
              </Link>
              <Link
                href="/mock-tests"
                className={buttonVariants({
                  size: "lg",
                  variant: "outline",
                  className: "w-full sm:w-auto px-7",
                })}
              >
                <Play className="w-4 h-4" />
                Mock test do
              </Link>
            </div>
          </div>
        </section>

        {/* 3 Simple Feature Cards */}
        <section className="w-full py-12 sm:py-16">
          <div className="max-w-5xl mx-auto px-4">
            <div className="grid gap-5 sm:grid-cols-3">
              <div className="nk-card p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0070f3] flex items-center justify-center">
                  <Timer className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-foreground">Timer ke saath exam</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Apna time set karo, sawal mark karo aur poora test asli computer exam ki tarah attempt karo.
                </p>
              </div>

              <div className="nk-card p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#00a86b] flex items-center justify-center">
                  <Shuffle className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-foreground">Random sawal har baar</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Har attempt mein sawal aur options ka order badal jata hai, taaki har baar nayi practice ho.
                </p>
              </div>

              <div className="nk-card p-6 space-y-3">
                <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-[#e8682f] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-bold text-foreground">Result aur sahi jawab</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Negative marking ke saath turant score dekho, aur har sawal mein apna aur sahi jawab milao.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Sample Question */}
        <section className="w-full pb-16 px-4">
          <SampleQuestionCard />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
