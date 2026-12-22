import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";

export default async function PrivacyPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto px-4 py-12 space-y-6">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Papers uploaded by a guest visitor or logged-in user are kept strictly private to that browser session or account and are never listed publicly to other visitors.
        </p>
        <p className="text-slate-600 dark:text-slate-400">
          Guest sessions use an HTTP-only cookie solely to keep your uploaded tests and attempts separate from other visitors. You can delete your own uploaded tests at any time.
        </p>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Back to Home
        </Link>
      </main>
    </div>
  );
}
