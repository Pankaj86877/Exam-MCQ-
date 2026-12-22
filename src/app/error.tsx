"use client";

import Link from "next/link";
import NeepankLogo from "@/components/NeepankLogo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4 text-center">
      <div className="mb-8">
        <Link href="/" className="inline-flex">
          <NeepankLogo size="lg" showToolName />
        </Link>
      </div>
      <div className="nk-card p-8 sm:p-10 max-w-md w-full space-y-4">
        <h1 className="text-2xl font-bold">Arre, kuch gadbad ho gayi</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Is page ko load karne mein thodi dikkat aayi. Ek baar phir koshish karo ya home par wapas jao.
        </p>
        {error?.message && !error.message.includes("Minified React error") && (
          <p className="text-xs bg-muted/60 border border-border rounded-lg p-3 text-left break-words font-mono text-muted-foreground">
            {error.message}
          </p>
        )}
        {error?.digest && (
          <p className="text-xs font-mono text-muted-foreground">
            Ref: {error.digest}
          </p>
        )}
        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button onClick={reset}>
            <RotateCcw className="w-4 h-4" />
            Phir try karo
          </Button>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            <Home className="w-4 h-4" />
            Home par wapas jao
          </Link>
        </div>
      </div>
    </div>
  );
}
