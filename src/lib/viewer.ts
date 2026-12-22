import crypto from "crypto";
import { cookies } from "next/headers";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export const GUEST_COOKIE_NAME = "sep_guest_id";

export interface CurrentViewer {
  kind: "user" | "guest" | "none";
  userId: string | null;
  name: string;
  email: string | null;
  guestCookieId: string | null;
}

/**
 * Generates an opaque email for a browser-scoped guest user so every fresh browser
 * has an isolated identity and cannot see another guest's uploaded tests.
 */
export function guestEmailFromToken(token: string): string {
  return `guest-${token}@guest.sarkariexam.local`;
}

/**
 * Reads the current authenticated user OR existing guest cookie (does not create a DB user).
 */
export async function getCurrentViewer(): Promise<CurrentViewer> {
  let guestCookieId: string | null = null;
  try {
    const cookieStore = await cookies();
    guestCookieId = cookieStore.get(GUEST_COOKIE_NAME)?.value || null;
  } catch {
    guestCookieId = null;
  }

  try {
    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      return {
        kind: "user",
        userId: session.user.id,
        name: session.user.name || "Student",
        email: session.user.email || null,
        guestCookieId,
      };
    }
  } catch (err) {
    console.warn("getServerSession failed (falling back to guest):", err);
  }

  if (guestCookieId && /^[a-f0-9-]{16,64}$/i.test(guestCookieId)) {
    try {
      const guestUser = await prisma.user.findUnique({
        where: { email: guestEmailFromToken(guestCookieId) },
      });
      if (guestUser) {
        return {
          kind: "guest",
          userId: guestUser.id,
          name: "Guest",
          email: null,
          guestCookieId,
        };
      }
    } catch (err) {
      console.warn("Guest user lookup failed:", err);
    }
    return {
      kind: "none",
      userId: null,
      name: "Guest",
      email: null,
      guestCookieId,
    };
  }

  return {
    kind: "none",
    userId: null,
    name: "Guest",
    email: null,
    guestCookieId: null,
  };
}

/**
 * Ensures there is a real DB User ID for the current request:
 * - Logged-in user: returns session user ID
 * - Guest visitor: creates/reuses an isolated guest User keyed by an httpOnly cookie
 */
export async function getOrCreateViewerUser(): Promise<{
  userId: string;
  isGuest: boolean;
  newGuestToken: string | null;
}> {
  let session = null;
  try {
    session = await getServerSession(authOptions);
  } catch (err) {
    console.warn("getServerSession failed in getOrCreateViewerUser (falling back to guest):", err);
  }
  if (session?.user?.id) {
    return { userId: session.user.id, isGuest: false, newGuestToken: null };
  }

  const cookieStore = await cookies();
  const existingToken = cookieStore.get(GUEST_COOKIE_NAME)?.value || null;
  const isValidToken =
    existingToken !== null && /^[a-f0-9-]{16,64}$/i.test(existingToken);

  const token = isValidToken ? existingToken : crypto.randomUUID();
  const guestEmail = guestEmailFromToken(token);

  const guestUser = await prisma.user.upsert({
    where: { email: guestEmail },
    update: {},
    create: {
      email: guestEmail,
      name: "Guest",
      role: "STUDENT",
    },
  });

  return {
    userId: guestUser.id,
    isGuest: true,
    newGuestToken: isValidToken ? null : token,
  };
}

/**
 * Cookie options for the isolated guest session cookie.
 */
export function guestCookieOptions() {
  return {
    name: GUEST_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  };
}

/**
 * Checks whether the current viewer is allowed to access a test.
 * Public system tests are visible to all; uploaded tests are strictly private to their owner.
 */
export function canAccessTest(
  test: { isPublic: boolean; ownerUserId: string | null },
  viewerUserId: string | null
): boolean {
  if (test.isPublic) return true;
  if (!viewerUserId) return false;
  return test.ownerUserId === viewerUserId;
}

/**
 * Counts how many uploaded tests / documents / attempts belong to the current guest cookie
 * so signup can offer to merge them into the new account.
 */
export async function getGuestAssetCounts(): Promise<{
  hasGuestData: boolean;
  testsCount: number;
  attemptsCount: number;
  docsCount: number;
}> {
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value || null;
  if (!guestToken || !/^[a-f0-9-]{16,64}$/i.test(guestToken)) {
    return { hasGuestData: false, testsCount: 0, attemptsCount: 0, docsCount: 0 };
  }

  const guestUser = await prisma.user.findUnique({
    where: { email: guestEmailFromToken(guestToken) },
  });
  if (!guestUser) {
    return { hasGuestData: false, testsCount: 0, attemptsCount: 0, docsCount: 0 };
  }

  const [testsCount, attemptsCount, docsCount] = await Promise.all([
    prisma.test.count({ where: { ownerUserId: guestUser.id } }),
    prisma.testAttempt.count({ where: { userId: guestUser.id } }),
    prisma.pdfDocument.count({ where: { userId: guestUser.id } }),
  ]);

  return {
    hasGuestData: testsCount > 0 || attemptsCount > 0 || docsCount > 0,
    testsCount,
    attemptsCount,
    docsCount,
  };
}
