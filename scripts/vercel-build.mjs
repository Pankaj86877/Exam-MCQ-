import { execSync } from "node:child_process";

const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";

const isPostgres =
  databaseUrl.startsWith("postgres://") ||
  databaseUrl.startsWith("postgresql://");

const schema = isPostgres
  ? "prisma/schema.postgres.prisma"
  : "prisma/schema.prisma";

const env = databaseUrl ? { ...process.env, DATABASE_URL: databaseUrl } : process.env;

console.log(
  `[build] Using Prisma schema: ${schema} (${isPostgres ? "PostgreSQL" : "SQLite"})`
);

execSync(`npx prisma generate --schema=${schema}`, {
  stdio: "inherit",
  env,
});

if (isPostgres) {
  // Neon/Vercel Postgres pooled URLs can stall DDL locks during prisma db push; prefer unpooled URL when available
  const pushUrl =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    databaseUrl;
  console.log("[build] Syncing PostgreSQL schema with prisma db push...");
  try {
    execSync(`npx prisma db push --schema=${schema} --skip-generate --accept-data-loss`, {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: pushUrl },
    });
  } catch (err) {
    console.warn(
      "[build] Warning: prisma db push failed during build (will still continue to next build):",
      err instanceof Error ? err.message : err
    );
  }
}

execSync("npx next build", {
  stdio: "inherit",
  env,
});
