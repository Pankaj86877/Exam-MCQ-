import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";
import { Globe } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12 space-y-6">
        <div className="nk-card p-6 sm:p-8 space-y-5">
          <h1 className="text-2xl sm:text-3xl font-bold">Contact Neepank</h1>
          <p className="text-muted-foreground leading-relaxed">
            Koi problem aa rahi hai ya koi feature chahiye? Neepank website par jaake humse sampark kar sakte ho.
          </p>
          <div className="p-4 rounded-xl bg-secondary border border-border flex items-center gap-3 text-sm">
            <Globe className="w-5 h-5 text-primary shrink-0" />
            <a
              href="https://www.neepank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-primary hover:underline"
            >
              www.neepank.com
            </a>
          </div>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Home par wapas jao
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
