import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";

export default async function TermsPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-12 space-y-6">
        <h1 className="text-3xl font-bold">Terms of Service</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Sarkari Exam Practice is an independent practice tool for competitive exams. We are not affiliated with SSC, IBPS, SBI, RRB, or any government body.
        </p>
        <p className="text-slate-600 dark:text-slate-400">
          You are responsible for ensuring you have the right to upload any question papers or documents you convert into private practice tests. Uploaded papers are intended for your personal exam preparation.
        </p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Back to Home
        </Link>
      </main>
    </div>
  );
}
