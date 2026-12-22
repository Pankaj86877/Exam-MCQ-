import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import {
  GUEST_COOKIE_NAME,
  guestEmailFromToken,
  getGuestAssetCounts,
} from "@/lib/viewer";
import { formatSafeServerError } from "@/lib/error-message";

export async function GET() {
  try {
    const counts = await getGuestAssetCounts();
    return NextResponse.json(counts);
  } catch {
    return NextResponse.json({
      hasGuestData: false,
      testsCount: 0,
      attemptsCount: 0,
      docsCount: 0,
    });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const rawEmail = typeof body?.email === "string" ? body.email : "";
    const email = rawEmail.trim().toLowerCase();
    const password = typeof body?.password === "string" ? body.password : "";
    const mergeGuest = body?.mergeGuest !== false;

    if (!name || name.length < 2) {
      return NextResponse.json(
        { message: "Please enter your full name (at least 2 characters)." },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { message: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          message:
            "An account with this email already exists. Please log in instead.",
          code: "EMAIL_EXISTS",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const cookieStore = await cookies();
    const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value || null;
    const isValidGuestToken =
      guestToken !== null && /^[a-f0-9-]{16,64}$/i.test(guestToken);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          passwordHash: hashedPassword,
          role: "STUDENT",
        },
      });

      let mergedTests = 0;
      let mergedAttempts = 0;

      if (mergeGuest && isValidGuestToken && guestToken) {
        const guestUser = await tx.user.findUnique({
          where: { email: guestEmailFromToken(guestToken) },
        });
        if (guestUser) {
          const [tRes, aRes, dRes] = await Promise.all([
            tx.test.updateMany({
              where: { ownerUserId: guestUser.id },
              data: { ownerUserId: user.id },
            }),
            tx.testAttempt.updateMany({
              where: { userId: guestUser.id },
              data: { userId: user.id },
            }),
            tx.pdfDocument.updateMany({
              where: { userId: guestUser.id },
              data: { userId: user.id },
            }),
          ]);
          mergedTests = tRes.count + dRes.count;
          mergedAttempts = aRes.count;
        }
      }

      return { user, mergedTests, mergedAttempts };
    });

    const response = NextResponse.json(
      {
        message: "Account created successfully!",
        user: { id: result.user.id, email: result.user.email, name: result.user.name },
        mergedTests: result.mergedTests,
        mergedAttempts: result.mergedAttempts,
      },
      { status: 201 }
    );

    if (mergeGuest && isValidGuestToken) {
      response.cookies.delete(GUEST_COOKIE_NAME);
    }

    return response;
  } catch (error: unknown) {
    console.error("Registration error:", error);

    // Handle Prisma unique constraint race cleanly
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        {
          message:
            "An account with this email already exists. Please log in instead.",
          code: "EMAIL_EXISTS",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        message: formatSafeServerError(
          error,
          "Unable to create your account right now. Please check your details and try again in a moment."
        ),
      },
      { status: 500 }
    );
  }
}
