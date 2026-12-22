import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { FileQuestion, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 text-center">
      <Link href="/" className="font-bold text-2xl tracking-tight text-slate-900 dark:text-slate-100 mb-8">
        Sarkari Exam <span className="text-blue-600 dark:text-blue-500">Practice</span>
      </Link>
      <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 mb-4">
        <FileQuestion className="w-8 h-8" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 mb-2">
        Page Not Found
      </h1>
      <p className="text-slate-500 dark:text-slate-400 max-w-md mb-8">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <Link href="/" className={buttonVariants()}>
          <Home className="w-4 h-4 mr-2" />
          Home
        </Link>
        <Link href="/mock-tests" className={buttonVariants({ variant: "outline" })}>
          Browse Mock Tests
        </Link>
      </div>
    </div>
  );
}
