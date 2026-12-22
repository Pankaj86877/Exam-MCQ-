"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { Menu, X, Home, FileText, LayoutDashboard, BookOpen, LogIn, LogOut } from "lucide-react";
import NeepankLogo from "@/components/NeepankLogo";
import ThemeToggle from "@/components/ThemeToggle";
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
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      {/* Subtle Neepank brand gradient hairline */}
      <div className="h-[3px] w-full nk-topbar-accent" />

      <div className="max-w-6xl mx-auto px-4 h-15 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center shrink-0"
          onClick={() => setMenuOpen(false)}
        >
          <NeepankLogo size="md" showToolName />
        </Link>

        {/* Desktop links: Home, Mock Tests, PDF Exam, Dashboard */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            href="/"
            className="text-sm font-medium text-foreground/80 hover:text-primary whitespace-nowrap shrink-0 transition-colors"
          >
            Home
          </Link>
          <Link
            href="/mock-tests"
            className="text-sm font-medium text-foreground/80 hover:text-primary whitespace-nowrap shrink-0 transition-colors"
          >
            Mock Tests
          </Link>
          <Link
            href="/pdf-exam"
            className="text-sm font-medium text-foreground/80 hover:text-primary whitespace-nowrap shrink-0 transition-colors"
          >
            PDF Exam
          </Link>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-foreground/80 hover:text-primary whitespace-nowrap shrink-0 transition-colors"
          >
            Dashboard
          </Link>
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <ThemeToggle />
          {isAuthenticated ? (
            <>
              {userName && (
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap max-w-[120px] truncate">
                  {userName}
                </span>
              )}
              <Button
                variant="outline"
                size="sm"
                className="whitespace-nowrap"
                onClick={() => signOut({ callbackUrl: "/" })}
              >
                <LogOut className="w-4 h-4 mr-1" />
                Logout
              </Button>
            </>
          ) : (
            <Link
              href="/login"
              className={buttonVariants({ size: "sm", className: "whitespace-nowrap" })}
            >
              Login
            </Link>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <ThemeToggle />
          <button
            type="button"
            aria-label={menuOpen ? "Menu band karo" : "Menu kholo"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-border bg-card text-foreground hover:bg-muted shrink-0"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-border bg-card px-4 py-3 space-y-1.5 shadow-lg">
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-primary" />
            Home
          </Link>
          <Link
            href="/mock-tests"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-primary" />
            Mock Tests
          </Link>
          <Link
            href="/pdf-exam"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-primary" />
            PDF Exam
          </Link>
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-foreground hover:bg-muted whitespace-nowrap"
          >
            <LayoutDashboard className="w-4 h-4 text-primary" />
            Dashboard
          </Link>
          <div className="pt-2 border-t border-border">
            {isAuthenticated ? (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => {
                  setMenuOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
              >
                <LogOut className="w-4 h-4 mr-1.5" />
                Logout
              </Button>
            ) : (
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className={buttonVariants({ className: "w-full" })}
              >
                <LogIn className="w-4 h-4 mr-1.5" />
                Login
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
