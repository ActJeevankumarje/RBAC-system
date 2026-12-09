// lib/db.ts
// The ONE place in the app that creates a database client.
// Every other file does:  import { db } from "@/lib/db";

import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    // Fail fast with a clear message instead of a confusing connection error later.
    throw new Error("DATABASE_URL is not set. Add it to your .env file.");
  }

  // Prisma 7: queries go through a "driver adapter" that wraps the standard
  // Node.js Postgres driver (`pg`). The adapter owns the connection pool.
  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({
    adapter,
    // In development, print warnings & errors. Add "query" to see every SQL statement.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

// `globalThis` survives Next.js hot reloads in development; module variables don't.
// We park the client there so each reload reuses it instead of opening a new pool.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
