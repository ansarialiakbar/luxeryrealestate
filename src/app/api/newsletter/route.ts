import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { newsletterSignups } from "@/db/schema";
import { eq } from "drizzle-orm";

const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
});

const memoryEmails: { id: number; email: string; createdAt: string }[] = [];
let nextMemoryId = 1;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, storage: "memory", error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        storage: isDatabaseConfigured ? "neon" : "memory",
        error: parsed.error.issues[0]?.message ?? "Invalid email address.",
      },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();

  if (isDatabaseConfigured && db) {
    try {
      const existing = await db
        .select({ id: newsletterSignups.id })
        .from(newsletterSignups)
        .where(eq(newsletterSignups.email, email))
        .limit(1);

      if (existing.length > 0) {
        return NextResponse.json({
          ok: true,
          id: existing[0].id,
          duplicate: true,
          storage: "neon",
        });
      }

      const [inserted] = await db
        .insert(newsletterSignups)
        .values({ email })
        .returning({ id: newsletterSignups.id });

      return NextResponse.json({
        ok: true,
        id: inserted.id,
        storage: "neon",
      });
    } catch (err) {
      console.error("[POST /api/newsletter] Neon error, falling back to memory:", err);
    }
  }

  const existingMem = memoryEmails.find((item) => item.email === email);
  if (existingMem) {
    return NextResponse.json({
      ok: true,
      id: existingMem.id,
      duplicate: true,
      storage: "memory",
    });
  }

  const entry = {
    id: nextMemoryId++,
    email,
    createdAt: new Date().toISOString(),
  };
  memoryEmails.push(entry);

  return NextResponse.json({
    ok: true,
    id: entry.id,
    storage: "memory",
  });
}
