import { NextResponse } from "next/server";
import { getResidenceByFloorOrId } from "@/lib/residences-service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return NextResponse.json(
      { error: "Invalid residence id or floor number." },
      { status: 400 }
    );
  }

  const { residence, source } = await getResidenceByFloorOrId(numericId);

  if (!residence) {
    return NextResponse.json(
      { error: "Residence not found.", source },
      { status: 404 }
    );
  }

  return NextResponse.json({ residence, source });
}
