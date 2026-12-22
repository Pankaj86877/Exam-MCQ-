"use client";

import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center">
      <Link href="/" className="font-bold text-2xl tracking-tight text-slate-900 dark:text-slate-100 mb-6">
        Sarkari Exam <span className="text-blue-600 dark:text-blue-500">Practice</span>
      </Link>
      <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
        Something went wrong
      </h1>
      <p className="text-slate-500 dark:text-slate-400 max-w-md mb-4">
        We hit an unexpected issue loading this page. Please try again or go back home.
      </p>
      {error?.digest && (
        <p className="text-xs font-mono text-slate-400 mb-6">
          Error reference: {error.digest}
        </p>
      )}
      <div className="flex gap-3">
        <Button onClick={reset}>Try Again</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Home
        </Link>
      </div>
    </div>
  );
}
