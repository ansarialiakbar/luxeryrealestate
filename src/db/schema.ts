import {
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const residences = pgTable("residences", {
  id: serial("id").primaryKey(),
  floorNumber: integer("floor_number").notNull().unique(),
  unitCode: varchar("unit_code", { length: 32 }).notNull(),
  title: varchar("title", { length: 120 }).notNull(),
  type: varchar("type", { length: 32 }).notNull(), // 'residence' | 'penthouse'
  bedrooms: integer("bedrooms").notNull(),
  bathrooms: real("bathrooms").notNull(),
  sqft: integer("sqft").notNull(),
  priceLabel: varchar("price_label", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).notNull(),
  description: text("description").notNull(),
  cutawayImageUrl: text("cutaway_image_url").notNull(),
  hoverBandTopPct: real("hover_band_top_pct").notNull(),
  hoverBandHeightPct: real("hover_band_height_pct").notNull(),
});

export const rooms = pgTable("rooms", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id")
    .notNull()
    .references(() => residences.id, { onDelete: "cascade" }),
  slug: varchar("slug", { length: 64 }).notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  imageUrl: text("image_url").notNull(),
  hotspotX: real("hotspot_x").notNull(),
  hotspotY: real("hotspot_y").notNull(),
  sortOrder: integer("sort_order").notNull(),
});

export const inquiries = pgTable("inquiries", {
  id: serial("id").primaryKey(),
  residenceId: integer("residence_id").references(() => residences.id, {
    onDelete: "set null",
  }),
  inquiryType: varchar("inquiry_type", { length: 32 }).notNull(), // 'private_tour' | 'floor_plan'
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 180 }).notNull(),
  phone: varchar("phone", { length: 64 }),
  preferredDate: varchar("preferred_date", { length: 64 }),
  message: text("message"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const newsletterSignups = pgTable("newsletter_signups", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 180 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type ResidenceRow = typeof residences.$inferSelect;
export type NewResidenceRow = typeof residences.$inferInsert;
export type RoomRow = typeof rooms.$inferSelect;
export type NewRoomRow = typeof rooms.$inferInsert;
export type InquiryRow = typeof inquiries.$inferSelect;
export type NewInquiryRow = typeof inquiries.$inferInsert;
export type NewsletterSignupRow = typeof newsletterSignups.$inferSelect;
