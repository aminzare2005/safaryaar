import {
  sqliteTable,
  text,
  integer,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const tours = sqliteTable(
  "tours",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sourceAgency: text("source_agency").notNull().default("jabama"),
    externalId: text("external_id").notNull(),
    publicId: text("public_id").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    shortDescription: text("short_description"),
    fullDescription: text("full_description"),
    originCity: text("origin_city"),
    destinationCity: text("destination_city"),
    destinationProvince: text("destination_province"),
    destinationZone: text("destination_zone"),
    durationDays: integer("duration_days").notNull().default(1),
    durationNights: integer("duration_nights").notNull().default(0),
    priceAmount: integer("price_amount").notNull().default(0),
    discountedPrice: integer("discounted_price"),
    currency: text("currency").notNull().default("تومان"),
    accommodationType: text("accommodation_type"),
    transportation: text("transportation"),
    difficultyLevel: text("difficulty_level"),
    difficultyLabel: text("difficulty_label"),
    ageGroup: text("age_group"),
    ratingAvg: real("rating_avg"),
    reviewsCount: integer("reviews_count").notNull().default(0),
    availableSeats: integer("available_seats").notNull().default(0),
    isLuxury: integer("is_luxury", { mode: "boolean" }).notNull().default(false),
    isTrusted: integer("is_trusted", { mode: "boolean" }).notNull().default(false),
    isConfirmedDeparture: integer("is_confirmed_departure", { mode: "boolean" })
      .notNull()
      .default(false),
    isAvailable: integer("is_available", { mode: "boolean" }).notNull().default(false),
    mealsJson: text("meals_json"),
    badgesJson: text("badges_json"),
    categoriesJson: text("categories_json"),
    inclusionsJson: text("inclusions_json"),
    departureDatesJson: text("departure_dates_json"),
    itinerariesJson: text("itineraries_json"),
    cancellationPolicyJson: text("cancellation_policy_json"),
    thumbnailUrl: text("thumbnail_url"),
    sourceUrl: text("source_url").notNull(),
    syncedAt: text("synced_at").notNull(),
    rawPayloadJson: text("raw_payload_json"),
  },
  (table) => [
    uniqueIndex("tours_agency_public_id_uidx").on(table.sourceAgency, table.publicId),
    index("tours_dest_city_idx").on(table.destinationCity),
    index("tours_dest_zone_idx").on(table.destinationZone),
    index("tours_price_idx").on(table.priceAmount),
    index("tours_available_idx").on(table.isAvailable),
    index("tours_luxury_idx").on(table.isLuxury),
  ],
);

export const affiliateClicks = sqliteTable(
  "affiliate_clicks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tourId: integer("tour_id")
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    sourceAgency: text("source_agency").notNull(),
    publicId: text("public_id").notNull(),
    queryContext: text("query_context"),
    sessionId: text("session_id"),
    clickedAt: text("clicked_at").notNull(),
  },
  (table) => [
    index("affiliate_clicks_tour_idx").on(table.tourId),
    index("affiliate_clicks_clicked_at_idx").on(table.clickedAt),
  ],
);

export type TourRow = typeof tours.$inferSelect;
export type NewTourRow = typeof tours.$inferInsert;
export type AffiliateClickRow = typeof affiliateClicks.$inferSelect;
