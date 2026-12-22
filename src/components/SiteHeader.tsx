"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Menu, X, FileText, LayoutDashboard, BookOpen, LogOut } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";

interface SiteHeaderProps {
  isAuthenticated?: boolean;
  userName?: string | null;
}

export default function SiteHeader({
  isAuthenticated = false,
  userName,
}: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="font-bold text-base sm:text-xl tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          onClick={() => setMenuOpen(false)}
        >
          Sarkari Exam <span className="text-blue-600 dark:text-blue-500">Practice</span>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            href="/mock-tests"
            className="text-sm font-medium text-slate-700 hover:text-blue-600 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
          >
            Mock Tests
          </Link>
          <Link
            href="/pdf-exam"
            className="text-sm font-medium text-slate-700 hover:text-blue-600 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
          >
            Upload Paper
          </Link>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-slate-700 hover:text-blue-600 dark:text-slate-200 whitespace-nowrap shrink-0 transition-colors"
          >
            Dashboard
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <>
              {userName && (
                <span className="text-sm text-slate-600 dark:text-slate-300 whitespace-nowrap max-w-[140px] truncate">
                  {userName}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                className="whitespace-nowrap"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="w-4 h-4 mr-1.5" />
                Log Out
              </Button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={buttonVariants({ variant: "outline", size: "sm", className: "whitespace-nowrap" })}
              >
                Log In
              </Link>
              <Link
                href="/signup"
                className={buttonVariants({ size: "sm", className: "whitespace-nowrap" })}
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger button */}
        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center p-2 rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 shrink-0"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 space-y-2 shadow-lg">
          <Link
            href="/mock-tests"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            Mock Tests
          </Link>
          <Link
            href="/pdf-exam"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            Upload Paper
          </Link>
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap"
          >
            <LayoutDashboard className="w-4 h-4 text-blue-600" />
            Dashboard
          </Link>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-2">
            {isAuthenticated ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setMenuOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Log Out
              </Button>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className={buttonVariants({ variant: "outline", className: "w-full" })}
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMenuOpen(false)}
                  className={buttonVariants({ className: "w-full" })}
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
