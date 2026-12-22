"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ArrowLeft } from "lucide-react";
import NeepankLogo from "@/components/NeepankLogo";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [guestInfo, setGuestInfo] = useState<{
    hasGuestData: boolean;
    testsCount: number;
    attemptsCount: number;
  }>({ hasGuestData: false, testsCount: 0, attemptsCount: 0 });
  const [mergeGuest, setMergeGuest] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    fetch("/api/auth/register")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.hasGuestData) {
          setGuestInfo(data);
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          mergeGuest: guestInfo.hasGuestData ? mergeGuest : false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.message || "Unable to create your account. Please check your details and try again."
        );
      }

      const signInRes = await signIn("credentials", {
        email: formData.email.trim(),
        password: formData.password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create your account right now. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground px-4 py-8">
      <div className="w-full max-w-md mb-6 flex items-center justify-between gap-2">
        <Link href="/" className="inline-flex shrink-0">
          <NeepankLogo size="md" showToolName />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/" className="text-xs sm:text-sm text-muted-foreground hover:text-primary flex items-center gap-1 whitespace-nowrap">
            <ArrowLeft className="w-4 h-4" />
            Home
          </Link>
        </div>
      </div>

      <Card className="w-full max-w-md nk-card">
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight text-center">
            Naya account banao
          </CardTitle>
          <CardDescription className="text-center">
            Apne papers, scores aur attempts hamesha save rakho
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-md dark:bg-red-900/30 dark:text-red-300 dark:border-red-900">
                {error}
              </div>
            )}

            {guestInfo.hasGuestData && (
              <label className="flex items-start gap-2.5 p-3 rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-900 cursor-pointer text-sm">
                <input
                  type="checkbox"
                  checked={mergeGuest}
                  onChange={(e) => setMergeGuest(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-blue-900 dark:text-blue-200">
                  Move my guest data ({guestInfo.testsCount} test{guestInfo.testsCount === 1 ? "" : "s"} and{" "}
                  {guestInfo.attemptsCount} attempt{guestInfo.attemptsCount === 1 ? "" : "s"}) to this new account.
                </span>
              </label>
            )}

            <div className="space-y-2">
              <Label htmlFor="name">Full Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="Your full name"
                required
                minLength={2}
                value={formData.name}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                value={formData.email}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder="At least 6 characters"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
              />
            </div>
            <Button className="w-full" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Sign Up"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex justify-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-blue-600 hover:underline dark:text-blue-500">
              Log in
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
