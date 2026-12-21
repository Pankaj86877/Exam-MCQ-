import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "file:./prisma/dev.db";

export default defineConfig({
  schema:
    databaseUrl.startsWith("postgres://") || databaseUrl.startsWith("postgresql://")
      ? "prisma/schema.postgres.prisma"
      : "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: databaseUrl,
  },
});
