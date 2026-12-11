import { db, sqlite } from "../db";
import { tours, type NewTourRow } from "../db/schema";
import { and, eq, isNull, notInArray, sql } from "drizzle-orm";

const BASE_URL = "https://api.jabama.tours/api/v1";
const PER_PAGE = 100;

interface JabamaListingTour {
  id: number;
  public_id: string;
  slug?: string;
  title: string;
  duration?: { days?: number; nights?: number };
  price?: {
    amount?: number;
    discounted_price?: number | null;
    currency?: string;
  };
  difficulty?: { level?: string; label?: string };
  age_group?: string;
  transportation?: string;
  accommodation_type?: string;
  meal_summary?: Record<string, unknown> | null;
  badges?: {
    luxury?: boolean;
    trusted_organizer?: boolean;
    confirmed_departure?: boolean;
    limited_capacity?: boolean;
  } | null;
  location?: {
    origin?: { name?: string };
    origins?: Array<{ name?: string }>;
    destination?: {
      name?: string;
      city?: { name?: string };
      zone?: { name?: string };
      meta_data?: {
        province_name_fa?: string;
        zone_name_fa?: string;
      };
    };
  };
  reviews?: {
    rating_avg?: string | number | null;
    count?: number | null;
  };
  is_available?: boolean;
  available_seats?: number;
  inclusions?: unknown;
  departure_dates?: unknown;
  itineraries?: unknown;
  thumbnail?: {
    url?: string;
    original_url?: string;
    variants?: {
      card?: { url?: string };
      pdp?: { url?: string };
    };
  } | null;
  short_description?: string | null;
  full_description?: string | null;
  categories?: unknown;
  tags?: unknown;
  cancellation_policy?: unknown;
}

interface JabamaListingResponse {
  data: {
    tours: {
      data: JabamaListingTour[];
      meta: {
        total: number;
        bookable_total?: number;
        current_page: number;
        last_page: number;
      };
    };
  };
}

async function fetchJsonWithRetry<T>(url: string, retries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(25000),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastError;
}

function mapTourToRow(t: JabamaListingTour, syncedAt: string): NewTourRow {
  const originCity =
    t.location?.origin?.name ?? t.location?.origins?.[0]?.name ?? null;
  const destinationCity =
    t.location?.destination?.name ?? t.location?.destination?.city?.name ?? null;
  const destinationProvince =
    t.location?.destination?.meta_data?.province_name_fa ?? null;
  const destinationZone =
    t.location?.destination?.zone?.name ??
    t.location?.destination?.meta_data?.zone_name_fa ??
    null;

  const ratingRaw = t.reviews?.rating_avg;
  const ratingAvg =
    ratingRaw !== null && ratingRaw !== undefined && ratingRaw !== ""
      ? Number.parseFloat(String(ratingRaw))
      : null;

  const thumbnailUrl =
    t.thumbnail?.variants?.card?.url ??
    t.thumbnail?.url ??
    t.thumbnail?.original_url ??
    null;

  const categoriesPayload =
    t.categories || t.tags
      ? { categories: t.categories ?? [], tags: t.tags ?? [] }
      : null;

  return {
    sourceAgency: "jabama",
    externalId: String(t.id),
    publicId: String(t.public_id),
    slug: String(t.slug ?? t.public_id),
    title: t.title ?? "تور بدون عنوان",
    shortDescription: t.short_description ?? null,
    fullDescription: t.full_description ?? null,
    originCity,
    destinationCity,
    destinationProvince,
    destinationZone,
    durationDays: Number(t.duration?.days ?? 1),
    durationNights: Number(t.duration?.nights ?? 0),
    priceAmount: Number(t.price?.amount ?? 0),
    discountedPrice:
      t.price?.discounted_price != null ? Number(t.price.discounted_price) : null,
    currency: t.price?.currency ?? "تومان",
    accommodationType: t.accommodation_type ?? null,
    transportation: t.transportation ?? null,
    difficultyLevel: t.difficulty?.level ?? null,
    difficultyLabel: t.difficulty?.label ?? null,
    ageGroup: t.age_group ?? null,
    ratingAvg: Number.isFinite(ratingAvg) ? ratingAvg : null,
    reviewsCount: Number(t.reviews?.count ?? 0),
    availableSeats: Number(t.available_seats ?? 0),
    isLuxury: Boolean(t.badges?.luxury),
    isTrusted: Boolean(t.badges?.trusted_organizer),
    isConfirmedDeparture: Boolean(t.badges?.confirmed_departure),
    isAvailable: Boolean(t.is_available),
    mealsJson: t.meal_summary ? JSON.stringify(t.meal_summary) : null,
    badgesJson: t.badges ? JSON.stringify(t.badges) : null,
    categoriesJson: categoriesPayload ? JSON.stringify(categoriesPayload) : null,
    inclusionsJson: t.inclusions ? JSON.stringify(t.inclusions) : null,
    departureDatesJson: t.departure_dates
      ? JSON.stringify(t.departure_dates)
      : null,
    itinerariesJson: t.itineraries ? JSON.stringify(t.itineraries) : null,
    cancellationPolicyJson: t.cancellation_policy
      ? JSON.stringify(t.cancellation_policy)
      : null,
    thumbnailUrl,
    sourceUrl: `https://jabama.tours/tour/${t.public_id}`,
    syncedAt,
    rawPayloadJson: JSON.stringify(t),
  };
}

function upsertBatch(rows: NewTourRow[]) {
  const tx = sqlite.transaction((batch: NewTourRow[]) => {
    for (const row of batch) {
      db.insert(tours)
        .values(row)
        .onConflictDoUpdate({
          target: [tours.sourceAgency, tours.publicId],
          set: {
            externalId: row.externalId,
            slug: row.slug,
            title: row.title,
            shortDescription: sql`COALESCE(${row.shortDescription}, ${tours.shortDescription})`,
            fullDescription: sql`COALESCE(${row.fullDescription}, ${tours.fullDescription})`,
            originCity: row.originCity,
            destinationCity: row.destinationCity,
            destinationProvince: row.destinationProvince,
            destinationZone: row.destinationZone,
            durationDays: row.durationDays,
            durationNights: row.durationNights,
            priceAmount: row.priceAmount,
            discountedPrice: row.discountedPrice,
            currency: row.currency,
            accommodationType: row.accommodationType,
            transportation: row.transportation,
            difficultyLevel: row.difficultyLevel,
            difficultyLabel: row.difficultyLabel,
            ageGroup: row.ageGroup,
            ratingAvg: row.ratingAvg,
            reviewsCount: row.reviewsCount,
            availableSeats: row.availableSeats,
            isLuxury: row.isLuxury,
            isTrusted: row.isTrusted,
            isConfirmedDeparture: row.isConfirmedDeparture,
            isAvailable: row.isAvailable,
            mealsJson: row.mealsJson,
            badgesJson: row.badgesJson,
            categoriesJson: sql`COALESCE(${row.categoriesJson}, ${tours.categoriesJson})`,
            inclusionsJson: row.inclusionsJson,
            departureDatesJson: row.departureDatesJson,
            itinerariesJson: row.itinerariesJson,
            cancellationPolicyJson: sql`COALESCE(${row.cancellationPolicyJson}, ${tours.cancellationPolicyJson})`,
            thumbnailUrl: row.thumbnailUrl,
            sourceUrl: row.sourceUrl,
            syncedAt: row.syncedAt,
            rawPayloadJson: row.rawPayloadJson,
          },
        })
        .run();
    }
  });
  tx(rows);
}

async function main() {
  const withDetails = process.argv.includes("--details");
  const syncedAt = new Date().toISOString();

  console.log("Fetching active Jabama tours (available_only=1) page 1...");
  const firstPage = await fetchJsonWithRetry<JabamaListingResponse>(
    `${BASE_URL}/tours/listing?page=1&per_page=${PER_PAGE}&available_only=1`,
  );

  const meta = firstPage.data.tours.meta;
  console.log(
    `Active tours: ${meta.total}, pages: ${meta.last_page}`,
  );

  const firstItems = firstPage.data.tours.data.filter((t) => Boolean(t.is_available));
  const allTours: JabamaListingTour[] = [...firstItems];
  upsertBatch(firstItems.map((t) => mapTourToRow(t, syncedAt)));
  console.log(`Synced page 1/${meta.last_page} (${allTours.length} active tours)`);

  for (let page = 2; page <= meta.last_page; page++) {
    const res = await fetchJsonWithRetry<JabamaListingResponse>(
      `${BASE_URL}/tours/listing?page=${page}&per_page=${PER_PAGE}&available_only=1`,
    );
    const items = res.data.tours.data.filter((t) => Boolean(t.is_available));
    allTours.push(...items);
    upsertBatch(items.map((t) => mapTourToRow(t, syncedAt)));
    console.log(`Synced page ${page}/${meta.last_page} (${allTours.length} active tours)`);
  }

  // Remove inactive/expired Jabama tours from SQLite (keep any referenced by affiliate_clicks)
  const activePublicIds = allTours.map((t) => String(t.public_id));
  if (activePublicIds.length > 0) {
    const deleted = db
      .delete(tours)
      .where(
        and(
          eq(tours.sourceAgency, "jabama"),
          notInArray(tours.publicId, activePublicIds),
          sql`${tours.id} NOT IN (SELECT DISTINCT tour_id FROM affiliate_clicks)`,
        ),
      )
      .run();
    if (deleted.changes > 0) {
      console.log(`Removed ${deleted.changes} inactive/expired tours from database.`);
    }
  }

  // Batch-fetch missing thumbnails from /homepage/tour-media (up to 24 public_ids per call)
  const missingThumbs = db
    .select({ publicId: tours.publicId })
    .from(tours)
    .where(isNull(tours.thumbnailUrl))
    .all();

  if (missingThumbs.length > 0) {
    console.log(`Fetching thumbnails for ${missingThumbs.length} tours via /homepage/tour-media...`);
    let updatedThumbs = 0;
    const batchSize = 24;
    for (let i = 0; i < missingThumbs.length; i += batchSize) {
      const batchIds = missingThumbs.slice(i, i + batchSize).map((r) => r.publicId);
      try {
        const mediaRes = await fetchJsonWithRetry<{
          data: Record<
            string,
            {
              url?: string;
              thumbnail_url?: string | null;
              variants?: { card?: { url?: string }; pdp?: { url?: string } };
              meta?: { variants?: { card?: { url?: string } } };
            }
          >;
        }>(`${BASE_URL}/homepage/tour-media?public_ids=${batchIds.join(",")}`);

        const updates: Array<{ publicId: string; url: string }> = [];
        for (const [pubId, media] of Object.entries(mediaRes.data ?? {})) {
          const thumbUrl =
            media?.variants?.card?.url ??
            media?.meta?.variants?.card?.url ??
            media?.url ??
            media?.thumbnail_url ??
            null;
          if (thumbUrl) updates.push({ publicId: pubId, url: thumbUrl });
        }

        if (updates.length > 0) {
          const tx = sqlite.transaction((items: Array<{ publicId: string; url: string }>) => {
            for (const u of items) {
              db.update(tours)
                .set({ thumbnailUrl: u.url })
                .where(eq(tours.publicId, u.publicId))
                .run();
            }
          });
          tx(updates);
          updatedThumbs += updates.length;
        }
      } catch (err) {
        console.warn(`Failed thumbnail batch at offset ${i}:`, err);
      }
    }
    console.log(`Updated thumbnails for ${updatedThumbs} tours.`);
  }

  if (withDetails) {
    console.log("Enriching tour details (short/full description, cancellation policy)...");
    const concurrency = 10;
    let processed = 0;
    for (let i = 0; i < allTours.length; i += concurrency) {
      const slice = allTours.slice(i, i + concurrency);
      const enriched = await Promise.all(
        slice.map(async (item) => {
          try {
            const detail = await fetchJsonWithRetry<{ data: JabamaListingTour }>(
              `${BASE_URL}/tours/${item.public_id}`,
            );
            return mapTourToRow(detail.data, syncedAt);
          } catch (err) {
            console.warn(`Failed detail for ${item.public_id}:`, err);
            return null;
          }
        }),
      );
      const valid = enriched.filter((r): r is NewTourRow => r !== null);
      if (valid.length > 0) upsertBatch(valid);
      processed += slice.length;
      if (processed % 50 === 0 || processed === allTours.length) {
        console.log(`Enriched ${processed}/${allTours.length} tours`);
      }
    }
  }

  console.log(`Done! Total synced: ${allTours.length} tours.`);
}

main().catch((err) => {
  console.error("Sync failed:", err);
  process.exit(1);
});
