import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { getCurrentViewer } from "@/lib/viewer";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const viewer = await getCurrentViewer();
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader isAuthenticated={viewer.kind === "user"} userName={viewer.name} />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-12 space-y-6">
        <div className="nk-card p-6 sm:p-8 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Neepank Exam Practice ke baare mein</h1>
          <p className="text-muted-foreground leading-relaxed">
            Sarkari Exam Practice, Neepank (neepank.com) ka ek simple aur free tool hai jo Indian students ke liye banaya gaya hai. Yahan aap apna PDF, Word document (DOC/DOCX) ya photo question paper upload karke asli computer exam jaisa mock test de sakte ho.
          </p>
          <p className="text-muted-foreground leading-relaxed">
            Do-column papers aur answer-key pages ko yeh tool automatically alag-alag padhta hai, taaki har sawal aur sahi jawab clean mile. Test ke baad aap turant score, negative marking aur har sawal ka review dekh sakte ho.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link href="/pdf-exam" className={buttonVariants()}>
              PDF upload karo
            </Link>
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
