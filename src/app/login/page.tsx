"use client";

import { useState } from "react";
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

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        email: formData.email.trim(),
        password: formData.password,
        redirect: false,
      });

      if (res?.error) {
        if (res.error === "Configuration") {
          throw new Error("Login service is not configured yet. Please contact the administrator.");
        }
        throw new Error("Invalid email or password. Please try again.");
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not log in right now. Please try again."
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
            Login karo
          </CardTitle>
          <CardDescription className="text-center">
            Apne scores aur saved papers dekhne ke liye login karo
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-md dark:bg-red-900/30 dark:text-red-300 dark:border-red-900">
                {error}
              </div>
            )}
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
                required
                value={formData.password}
                onChange={handleChange}
              />
            </div>
            <Button className="w-full" type="submit" disabled={loading}>
              {loading ? "Logging in..." : "Log In"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-2 items-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="font-medium text-blue-600 hover:underline dark:text-blue-500">
              Sign up
            </Link>
          </p>
          <Link href="/pdf-exam" className="text-xs text-slate-500 hover:underline">
            Or continue as guest to upload a question paper
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
