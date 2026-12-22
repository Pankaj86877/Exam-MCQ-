import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12">
        <div className="nk-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Privacy Policy</h1>
          <p className="text-muted-foreground leading-relaxed">
            Aap jo question paper upload karte ho, woh sirf aapke browser session ya account mein private rehta hai. Koi aur visitor aapka uploaded test nahi dekh sakta.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Guest sessions ke liye sirf ek HTTP-only cookie use hoti hai taaki aapke tests aur attempts alag aur safe rahein. Aap apna test kabhi bhi delete kar sakte ho.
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
