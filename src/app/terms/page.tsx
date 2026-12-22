import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="nk-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Terms of Service</h1>
          <p className="text-muted-foreground leading-relaxed">
            Neepank — Sarkari Exam Practice ek independent practice tool hai. Iska SSC, IBPS, SBI, RRB ya kisi sarkari sanstha se koi sambandh nahi hai.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Sirf wahi papers upload karein jo aap apni personal practice ke liye istemaal karne ka adhikar rakhte hain.
          </p>
          <div className="pt-2">
            <Link href="/" className={buttonVariants({ variant: "outline" })}>
              Home par wapas jao
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
