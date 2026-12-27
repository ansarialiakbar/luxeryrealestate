import { asc, desc, eq, or } from "drizzle-orm";
import { db, isDatabaseConfigured } from "@/db";
import {
  residences,
  rooms,
  type ResidenceRow,
  type RoomRow,
} from "@/db/schema";
import { SEED_RESIDENCES } from "@/db/seed-data";
import type { ResidenceDTO, ResidenceType, RoomDTO } from "@/lib/types";

export type DataSource = "neon" | "seed";

function mapRoomRow(row: RoomRow): RoomDTO {
  return {
    id: row.id,
    residenceId: row.residenceId,
    slug: row.slug,
    name: row.name,
    imageUrl: row.imageUrl,
    hotspotX: row.hotspotX,
    hotspotY: row.hotspotY,
    sortOrder: row.sortOrder,
  };
}

function mapResidenceRow(row: ResidenceRow, roomRows: RoomRow[]): ResidenceDTO {
  const type: ResidenceType =
    row.type === "penthouse" ? "penthouse" : "residence";
  return {
    id: row.id,
    floorNumber: row.floorNumber,
    unitCode: row.unitCode,
    title: row.title,
    type,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sqft: row.sqft,
    priceLabel: row.priceLabel,
    status: row.status,
    description: row.description,
    cutawayImageUrl: row.cutawayImageUrl,
    hoverBandTopPct: row.hoverBandTopPct,
    hoverBandHeightPct: row.hoverBandHeightPct,
    rooms: roomRows.map(mapRoomRow),
  };
}

export async function getResidences(): Promise<{
  residences: ResidenceDTO[];
  source: DataSource;
}> {
  if (!isDatabaseConfigured || !db) {
    return { residences: SEED_RESIDENCES, source: "seed" };
  }

  try {
    const [residenceRows, roomRows] = await Promise.all([
      db.select().from(residences).orderBy(desc(residences.floorNumber)),
      db.select().from(rooms).orderBy(asc(rooms.sortOrder), asc(rooms.id)),
    ]);

    if (residenceRows.length === 0) {
      return { residences: SEED_RESIDENCES, source: "seed" };
    }

    const roomsByResidence = new Map<number, RoomRow[]>();
    for (const room of roomRows) {
      const list = roomsByResidence.get(room.residenceId) ?? [];
      list.push(room);
      roomsByResidence.set(room.residenceId, list);
    }

    return {
      residences: residenceRows.map((row) =>
        mapResidenceRow(row, roomsByResidence.get(row.id) ?? [])
      ),
      source: "neon",
    };
  } catch (error) {
    console.warn(
      "[residences-service] Falling back to seed data:",
      error instanceof Error ? error.message : error
    );
    return { residences: SEED_RESIDENCES, source: "seed" };
  }
}

export async function getResidenceByFloorOrId(idOrFloor: number): Promise<{
  residence: ResidenceDTO | null;
  source: DataSource;
}> {
  if (!Number.isFinite(idOrFloor)) {
    return { residence: null, source: isDatabaseConfigured ? "neon" : "seed" };
  }

  const findInSeed = () =>
    SEED_RESIDENCES.find(
      (r) => r.id === idOrFloor || r.floorNumber === idOrFloor
    ) ?? null;

  if (!isDatabaseConfigured || !db) {
    return { residence: findInSeed(), source: "seed" };
  }

  try {
    const matched = await db
      .select()
      .from(residences)
      .where(
        or(eq(residences.id, idOrFloor), eq(residences.floorNumber, idOrFloor))
      )
      .limit(1);

    if (matched.length === 0) {
      const allCount = await db
        .select({ id: residences.id })
        .from(residences)
        .limit(1);
      if (allCount.length === 0) {
        return { residence: findInSeed(), source: "seed" };
      }
      return { residence: null, source: "neon" };
    }

    const row = matched[0];
    const roomRows = await db
      .select()
      .from(rooms)
      .where(eq(rooms.residenceId, row.id))
      .orderBy(asc(rooms.sortOrder), asc(rooms.id));

    return {
      residence: mapResidenceRow(row, roomRows),
      source: "neon",
    };
  } catch (error) {
    console.warn(
      "[residences-service] Falling back to seed data:",
      error instanceof Error ? error.message : error
    );
    return { residence: findInSeed(), source: "seed" };
  }
}
