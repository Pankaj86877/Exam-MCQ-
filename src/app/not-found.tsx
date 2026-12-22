import Link from "next/link";
import NeepankLogo from "@/components/NeepankLogo";
import { buttonVariants } from "@/components/ui/button";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4 text-center">
      <div className="mb-8">
        <Link href="/" className="inline-flex">
          <NeepankLogo size="lg" showToolName />
        </Link>
      </div>
      <div className="nk-card p-8 sm:p-10 max-w-md w-full space-y-4">
        <div className="text-5xl font-extrabold nk-gradient-text">404</div>
        <h1 className="text-2xl font-bold">Yeh page nahi mila</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Lagta hai aap galat link par aa gaye ho. Chalo wapas home chalte hain!
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link href="/" className={buttonVariants()}>
            <Home className="w-4 h-4" />
            Home par wapas jao
          </Link>
          <Link href="/mock-tests" className={buttonVariants({ variant: "outline" })}>
            Mock test do
          </Link>
        </div>
      </div>
    </div>
  );
}
