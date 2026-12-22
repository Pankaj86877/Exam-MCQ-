export function formatSafeServerError(error: unknown, fallback: string): string {
  const isObj = typeof error === "object" && error !== null;
  const code =
    isObj && "code" in error && typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : "";
  const name = error instanceof Error ? error.name : "";
  const rawMessage = error instanceof Error ? error.message : "";

  if (
    rawMessage.includes("NO_SECRET") ||
    rawMessage.includes("server configuration") ||
    (!process.env.NEXTAUTH_SECRET && process.env.NODE_ENV === "production" && name.includes("NextAuth"))
  ) {
    return "Missing NEXTAUTH_SECRET environment variable on the server. Add NEXTAUTH_SECRET in Vercel Project Settings -> Environment Variables and redeploy.";
  }

  if (code === "P1001" || code === "P1002") {
    return "Database server is unreachable (Prisma " + code + "). Check DATABASE_URL in Vercel Environment Variables.";
  }
  if (code === "P1003") {
    return "Database does not exist (Prisma P1003). Check DATABASE_URL in Vercel Environment Variables.";
  }
  if (code === "P1012" || rawMessage.includes("Environment variable not found: DATABASE_URL")) {
    return "Missing DATABASE_URL environment variable on the server. Add DATABASE_URL in Vercel Project Settings -> Environment Variables and redeploy.";
  }
  if (code === "P2021") {
    return "Database table is missing (Prisma P2021). Run prisma db push against your PostgreSQL database.";
  }
  if (code === "P2022") {
    return "Database column is missing (Prisma P2022). Run prisma db push to sync the schema.";
  }
  if (name === "PrismaClientInitializationError") {
    return "Database connection failed to initialize. Verify DATABASE_URL and SSL settings in Vercel.";
  }
  if (rawMessage && rawMessage.length <= 240 && !rawMessage.includes("postgres://") && !rawMessage.includes("postgresql://")) {
    return code ? `${rawMessage} (${code})` : rawMessage;
  }
  if (code) {
    return `${fallback} (code: ${code})`;
  }
  return fallback;
}
