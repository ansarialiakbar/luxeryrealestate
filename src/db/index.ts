import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL?.trim();

export const isDatabaseConfigured = Boolean(databaseUrl);

export const db: NeonHttpDatabase<typeof schema> | null = databaseUrl
  ? drizzle(neon(databaseUrl), { schema })
  : null;
