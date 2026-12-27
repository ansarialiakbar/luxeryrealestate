import { NextResponse } from "next/server";
import { getResidences } from "@/lib/residences-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const { residences, source } = await getResidences();
  return NextResponse.json({ residences, source });
}
