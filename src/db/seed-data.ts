import type { ResidenceDTO, RoomDTO } from "@/lib/types";

interface RoomSeedTemplate {
  slug: string;
  name: string;
  imageUrl: string;
  hotspotX: number;
  hotspotY: number;
  sortOrder: number;
}

const PENTHOUSE_ROOM_TEMPLATES: RoomSeedTemplate[] = [
  {
    slug: "great-room",
    name: "Great Room",
    imageUrl: "/images/room-great-room.png",
    hotspotX: 31,
    hotspotY: 60,
    sortOrder: 1,
  },
  {
    slug: "chefs-kitchen",
    name: "Chef's Kitchen",
    imageUrl: "/images/room-kitchen.png",
    hotspotX: 42,
    hotspotY: 36,
    sortOrder: 2,
  },
  {
    slug: "primary-suite",
    name: "Primary Suite",
    imageUrl: "/images/room-primary-suite.png",
    hotspotX: 77,
    hotspotY: 41,
    sortOrder: 3,
  },
  {
    slug: "spa-bath",
    name: "Spa Bath",
    imageUrl: "/images/room-spa-bath.png",
    hotspotX: 61,
    hotspotY: 72,
    sortOrder: 4,
  },
];

const RESIDENCE_ROOM_TEMPLATES: RoomSeedTemplate[] = [
  {
    slug: "great-room",
    name: "Great Room",
    imageUrl: "/images/room-great-room.png",
    hotspotX: 33,
    hotspotY: 55,
    sortOrder: 1,
  },
  {
    slug: "chefs-kitchen",
    name: "Chef's Kitchen",
    imageUrl: "/images/room-kitchen.png",
    hotspotX: 41,
    hotspotY: 41,
    sortOrder: 2,
  },
  {
    slug: "primary-suite",
    name: "Primary Suite",
    imageUrl: "/images/room-primary-suite.png",
    hotspotX: 65,
    hotspotY: 27,
    sortOrder: 3,
  },
  {
    slug: "spa-bath",
    name: "Spa Bath",
    imageUrl: "/images/room-spa-bath.png",
    hotspotX: 68,
    hotspotY: 63,
    sortOrder: 4,
  },
];

function buildRooms(residenceId: number, isPenthouse = false): RoomDTO[] {
  const templates = isPenthouse ? PENTHOUSE_ROOM_TEMPLATES : RESIDENCE_ROOM_TEMPLATES;
  return templates.map((tpl, idx) => ({
    id: residenceId * 100 + idx + 1,
    residenceId,
    slug: tpl.slug,
    name: tpl.name,
    imageUrl: tpl.imageUrl,
    hotspotX: tpl.hotspotX,
    hotspotY: tpl.hotspotY,
    sortOrder: tpl.sortOrder,
  }));
}

export const SEED_RESIDENCES: ResidenceDTO[] = [
  {
    id: 1,
    floorNumber: 31,
    unitCode: "PH-31",
    title: "Corner Penthouse",
    type: "penthouse",
    bedrooms: 3,
    bathrooms: 3.5,
    sqft: 3100,
    priceLabel: "FROM $6.0M",
    status: "AVAILABLE",
    description:
      "Crowning the tower with 270-degree Biscayne Bay and Miami skyline exposures, PH-31 pairs 12-foot ceilings and seamless wraparound terraces with book-matched Calacatta Viola marble, custom rift-cut white oak millwork, and a private elevator vestibule.",
    cutawayImageUrl: "/images/cutaway-penthouse.png",
    hoverBandTopPct: 12.5,
    hoverBandHeightPct: 6.5,
    rooms: buildRooms(1, true),
  },
  {
    id: 2,
    floorNumber: 28,
    unitCode: "28A",
    title: "Residence A",
    type: "residence",
    bedrooms: 3,
    bathrooms: 3.5,
    sqft: 2850,
    priceLabel: "FROM $4.8M",
    status: "AVAILABLE",
    description:
      "Elevated high above Brickell Bay, Residence 28A opens through a sculptural gallery into an expansive sunrise living room. Floor-to-ceiling low-iron glazing frames uninterrupted water views, anchored by a bespoke Italian stone kitchen and deep loggia.",
    cutawayImageUrl: "/images/cutaway-residence.png",
    hoverBandTopPct: 21.5,
    hoverBandHeightPct: 6,
    rooms: buildRooms(2),
  },
  {
    id: 3,
    floorNumber: 19,
    unitCode: "19A",
    title: "Residence A",
    type: "residence",
    bedrooms: 3,
    bathrooms: 3,
    sqft: 2650,
    priceLabel: "FROM $3.9M",
    status: "LIMITED",
    description:
      "Positioned at the architectural sweet spot of the facade, Residence 19A balances sweeping horizon vistas with intimate bayfront warmth. Split bedroom wings ensure quiet privacy around a sunlit great room dressed in travertine and brushed bronze.",
    cutawayImageUrl: "/images/cutaway-residence.png",
    hoverBandTopPct: 39.5,
    hoverBandHeightPct: 6,
    rooms: buildRooms(3),
  },
  {
    id: 4,
    floorNumber: 12,
    unitCode: "12B",
    title: "Residence B",
    type: "residence",
    bedrooms: 2,
    bathrooms: 2.5,
    sqft: 2150,
    priceLabel: "FROM $2.9M",
    status: "AVAILABLE",
    description:
      "A refined two-bedroom sanctuary tailored for effortless coastal living. Residence 12B features a generous corner dining terrace overlooking the palms of Brickell Key, wide-plank European oak flooring, and spa-caliber limestone baths.",
    cutawayImageUrl: "/images/cutaway-residence.png",
    hoverBandTopPct: 54.5,
    hoverBandHeightPct: 6,
    rooms: buildRooms(4),
  },
  {
    id: 5,
    floorNumber: 7,
    unitCode: "07A",
    title: "Residence A",
    type: "residence",
    bedrooms: 2,
    bathrooms: 2.5,
    sqft: 2080,
    priceLabel: "FROM $2.4M",
    status: "AVAILABLE",
    description:
      "Floating gently above the lush resort canopy and amenity deck, Residence 07A offers serene garden-meets-bay light. Thoughtful acoustic glazing, integrated Gaggenau appliances, and an oversized primary dressing suite define everyday calm.",
    cutawayImageUrl: "/images/cutaway-residence.png",
    hoverBandTopPct: 66.5,
    hoverBandHeightPct: 6,
    rooms: buildRooms(5),
  },
];
