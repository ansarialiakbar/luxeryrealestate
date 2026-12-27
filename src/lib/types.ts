export type ResidenceType = "residence" | "penthouse";
export type InquiryType = "private_tour" | "floor_plan";
export type ViewState = "tower" | "floorplan" | "room";

export interface RoomDTO {
  id: number;
  residenceId: number;
  slug: string;
  name: string;
  imageUrl: string;
  hotspotX: number; // percentage 0..100
  hotspotY: number; // percentage 0..100
  sortOrder: number;
}

export interface ResidenceDTO {
  id: number;
  floorNumber: number;
  unitCode: string;
  title: string;
  type: ResidenceType;
  bedrooms: number;
  bathrooms: number;
  sqft: number;
  priceLabel: string;
  status: string;
  description: string;
  cutawayImageUrl: string;
  hoverBandTopPct: number;
  hoverBandHeightPct: number;
  rooms: RoomDTO[];
}

export interface InquiryPayload {
  residenceId?: number | null;
  inquiryType: InquiryType;
  name: string;
  email: string;
  phone?: string;
  message?: string;
}

export interface InquiryResponse {
  ok: boolean;
  id?: number;
  storage: "neon" | "memory";
  error?: string;
}
