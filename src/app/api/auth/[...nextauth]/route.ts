import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);

function checkAuthConfig() {
  if (process.env.NODE_ENV === "production" && !process.env.NEXTAUTH_SECRET) {
    return NextResponse.json(
      {
        error: "MISSING_NEXTAUTH_SECRET",
        message:
          "Missing NEXTAUTH_SECRET environment variable on the server. Add NEXTAUTH_SECRET in Vercel Project Settings -> Environment Variables and redeploy.",
      },
      { status: 500 }
    );
  }
  return null;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  const configError = checkAuthConfig();
  if (configError) return configError;
  return handler(req, context);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ nextauth: string[] }> }
) {
  const configError = checkAuthConfig();
  if (configError) return configError;
  return handler(req, context);
}
