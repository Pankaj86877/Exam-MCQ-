import Link from "next/link";
import NeepankLogo from "@/components/NeepankLogo";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Link href="/" className="inline-flex">
              <NeepankLogo size="sm" showToolName />
            </Link>
            <p className="text-sm text-muted-foreground max-w-md">
              Apna PDF, DOC ya photo paper upload karke asli exam jaisa mock test practice karo — free aur simple.
            </p>
          </div>

          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
            <Link href="/about" className="hover:text-foreground whitespace-nowrap transition-colors">
              About
            </Link>
            <Link href="/contact" className="hover:text-foreground whitespace-nowrap transition-colors">
              Contact
            </Link>
            <Link href="/privacy" className="hover:text-foreground whitespace-nowrap transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-foreground whitespace-nowrap transition-colors">
              Terms
            </Link>
          </nav>
        </div>

        <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <p>Made for Indian students</p>
          <p>© {new Date().getFullYear()} Neepank — Sarkari Exam Practice. SSC, IBPS, SBI ya RBI se affiliated nahi hai.</p>
        </div>
      </div>
    </footer>
  );
}
