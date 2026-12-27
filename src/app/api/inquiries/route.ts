import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { inquiries } from "@/db/schema";
import type { InquiryResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

const inquirySchema = z.object({
  inquiryType: z.enum(["private_tour", "floor_plan"]),
  name: z.string().trim().min(1, "Name is required").max(120),
  email: z.string().trim().email("A valid email address is required").max(180),
  phone: z.string().trim().max(64).optional().or(z.literal("")),
  preferredDate: z.string().trim().max(64).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  residenceId: z.number().int().positive().nullable().optional(),
});

interface MemoryInquiry {
  id: number;
  inquiryType: "private_tour" | "floor_plan";
  name: string;
  email: string;
  phone: string | null;
  preferredDate: string | null;
  message: string | null;
  residenceId: number | null;
  createdAt: string;
}

const memoryInquiries: MemoryInquiry[] = [];
let nextMemoryId = 1;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    const res: InquiryResponse = {
      ok: false,
      storage: isDatabaseConfigured ? "neon" : "memory",
      error: "Invalid JSON payload.",
    };
    return NextResponse.json(res, { status: 400 });
  }

  const parsed = inquirySchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const res: InquiryResponse = {
      ok: false,
      storage: isDatabaseConfigured ? "neon" : "memory",
      error: firstIssue?.message ?? "Invalid inquiry submission.",
    };
    return NextResponse.json(res, { status: 400 });
  }

  const data = parsed.data;
  const phone = data.phone ? data.phone : null;
  const preferredDate = data.preferredDate ? data.preferredDate : null;
  const message = data.message ? data.message : null;
  const residenceId = data.residenceId ?? null;

  if (isDatabaseConfigured && db) {
    try {
      const [inserted] = await db
        .insert(inquiries)
        .values({
          residenceId,
          inquiryType: data.inquiryType,
          name: data.name,
          email: data.email,
          phone,
          preferredDate,
          message,
        })
        .returning({ id: inquiries.id });

      const res: InquiryResponse = {
        ok: true,
        id: inserted.id,
        storage: "neon",
      };
      return NextResponse.json(res, { status: 201 });
    } catch (error) {
      console.warn(
        "[api/inquiries] Falling back to memory storage:",
        error instanceof Error ? error.message : error
      );
    }
  }

  const id = nextMemoryId++;
  memoryInquiries.push({
    id,
    inquiryType: data.inquiryType,
    name: data.name,
    email: data.email,
    phone,
    preferredDate,
    message,
    residenceId,
    createdAt: new Date().toISOString(),
  });

  const res: InquiryResponse = {
    ok: true,
    id,
    storage: "memory",
  };
  return NextResponse.json(res, { status: 201 });
}
