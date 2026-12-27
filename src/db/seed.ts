import { eq } from "drizzle-orm";
import { db, isDatabaseConfigured } from "./index";
import { residences, rooms } from "./schema";
import { SEED_RESIDENCES } from "./seed-data";

async function seed() {
  if (!isDatabaseConfigured || !db) {
    console.error("DATABASE_URL is not set. Aborting seed.");
    process.exit(1);
  }

  console.log("Seeding The Solenne residences and rooms...");

  for (const res of SEED_RESIDENCES) {
    const existing = await db
      .select({ id: residences.id })
      .from(residences)
      .where(eq(residences.floorNumber, res.floorNumber))
      .limit(1);

    let residenceId: number;

    if (existing.length > 0) {
      residenceId = existing[0].id;
      await db
        .update(residences)
        .set({
          unitCode: res.unitCode,
          title: res.title,
          type: res.type,
          bedrooms: res.bedrooms,
          bathrooms: res.bathrooms,
          sqft: res.sqft,
          priceLabel: res.priceLabel,
          status: res.status,
          description: res.description,
          cutawayImageUrl: res.cutawayImageUrl,
          hoverBandTopPct: res.hoverBandTopPct,
          hoverBandHeightPct: res.hoverBandHeightPct,
        })
        .where(eq(residences.id, residenceId));
      console.log(`Updated Floor ${res.floorNumber} (${res.unitCode})`);
    } else {
      const [inserted] = await db
        .insert(residences)
        .values({
          floorNumber: res.floorNumber,
          unitCode: res.unitCode,
          title: res.title,
          type: res.type,
          bedrooms: res.bedrooms,
          bathrooms: res.bathrooms,
          sqft: res.sqft,
          priceLabel: res.priceLabel,
          status: res.status,
          description: res.description,
          cutawayImageUrl: res.cutawayImageUrl,
          hoverBandTopPct: res.hoverBandTopPct,
          hoverBandHeightPct: res.hoverBandHeightPct,
        })
        .returning({ id: residences.id });
      residenceId = inserted.id;
      console.log(`Inserted Floor ${res.floorNumber} (${res.unitCode})`);
    }

    const existingRooms = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.residenceId, residenceId));

    if (existingRooms.length === 0) {
      await db.insert(rooms).values(
        res.rooms.map((room) => ({
          residenceId,
          slug: room.slug,
          name: room.name,
          imageUrl: room.imageUrl,
          hotspotX: room.hotspotX,
          hotspotY: room.hotspotY,
          sortOrder: room.sortOrder,
        }))
      );
      console.log(`  Inserted ${res.rooms.length} rooms for ${res.unitCode}`);
    } else {
      console.log(
        `  Skipped rooms for ${res.unitCode} (${existingRooms.length} already present)`
      );
    }
  }

  console.log("Seed completed successfully.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
