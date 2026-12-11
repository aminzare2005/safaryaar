import { db, sqlite } from "../db";
import { tours, type NewTourRow } from "../db/schema";
import { and, eq, notInArray, sql } from "drizzle-orm";

const TOURAPI_BASE = "https://tourapi.snapptrip.com";
const IMG_HOST = "https://store.snapptrip.com";

interface RouteConfig {
  orig: string;
  dest: string;
  origName: string;
  destName: string;
  destProvince: string;
  destZone: string;
}

const ROUTES: RouteConfig[] = [
  { orig: "THR", dest: "KIH", origName: "تهران", destName: "کیش", destProvince: "هرمزگان", destZone: "جنوب" },
  { orig: "THR", dest: "GSM", origName: "تهران", destName: "قشم", destProvince: "هرمزگان", destZone: "جنوب" },
  { orig: "THR", dest: "MHD", origName: "تهران", destName: "مشهد", destProvince: "خراسان رضوی", destZone: "مشهد" },
  { orig: "THR", dest: "SYZ", origName: "تهران", destName: "شیراز", destProvince: "فارس", destZone: "مرکز" },
  { orig: "THR", dest: "IST", origName: "تهران", destName: "استانبول", destProvince: "ترکیه", destZone: "خارجی" },
  { orig: "SYZ", dest: "KIH", origName: "شیراز", destName: "کیش", destProvince: "هرمزگان", destZone: "جنوب" },
  { orig: "SYZ", dest: "MHD", origName: "شیراز", destName: "مشهد", destProvince: "خراسان رضوی", destZone: "مشهد" },
  { orig: "IFN", dest: "KIH", origName: "اصفهان", destName: "کیش", destProvince: "هرمزگان", destZone: "جنوب" },
  { orig: "MHD", dest: "KIH", origName: "مشهد", destName: "کیش", destProvince: "هرمزگان", destZone: "جنوب" },
];

interface SnappSolution {
  fromDate: string;
  toDate: string;
  isDomestic: boolean;
  departureFlight?: {
    airlineName?: string;
    flightNumber?: string;
    departureDateTime?: string;
    transportType?: string;
    passengerBaggage?: Array<{ text?: string }>;
  };
  returningFlight?: {
    airlineName?: string;
    flightNumber?: string;
    departureDateTime?: string;
  };
  hotel: {
    id: number;
    name: string;
    stars: number;
    rating?: number;
    reviewCount?: number;
    address?: string;
    thumbnails?: Array<{ src?: string; title?: string }>;
    rooms?: Array<{ roomTitle?: string }>;
  };
  pricing: {
    price: number;
    priceOff?: number;
  };
  badges?: Array<{ title?: string }>;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffDays(from: string, to: string): number {
  const ms = new Date(to).getTime() - new Date(from).getTime();
  return Math.max(1, Math.round(ms / (1000 * 60 * 60 * 24)));
}

function toPersianDigits(n: number): string {
  return String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${TOURAPI_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      clientId: "website",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${path}`);
  }
  return (await res.json()) as T;
}

function mapSolutionToRow(
  sol: SnappSolution,
  route: RouteConfig,
  syncedAt: string,
): NewTourRow {
  const nights = diffDays(sol.fromDate, sol.toDate);
  const days = nights + 1;

  // Pricing from SnappTrip is total Rial for 2 adults -> Toman per person = / 20
  const priceToman = Math.round(sol.pricing.price / 20);
  const discountedToman =
    sol.pricing.priceOff && sol.pricing.priceOff < sol.pricing.price
      ? Math.round(sol.pricing.priceOff / 20)
      : null;

  const stars = Number(sol.hotel.stars ?? 0);
  const starSuffix = stars > 0 ? ` (${toPersianDigits(stars)} ستاره)` : "";
  const title = `تور ${route.destName} — ${sol.hotel.name}${starSuffix}`;

  const thumbPath = sol.hotel.thumbnails?.[0]?.src;
  const thumbnailUrl = thumbPath
    ? thumbPath.startsWith("http")
      ? thumbPath
      : `${IMG_HOST}${thumbPath}`
    : null;

  const included: Array<{ title: string; service_name: string }> = [
    {
      title: `پرواز رفت و برگشت (${sol.departureFlight?.airlineName ?? "هواپیمایی منتخب"})`,
      service_name: "حمل‌ونقل",
    },
    {
      title: `${sol.hotel.name} — ${sol.hotel.rooms?.[0]?.roomTitle ?? "اتاق استاندارد"}`,
      service_name: "اقامت",
    },
  ];
  if (sol.departureFlight?.passengerBaggage?.[0]?.text) {
    included.push({
      title: `بار مجاز: ${sol.departureFlight.passengerBaggage[0].text}`,
      service_name: "بار",
    });
  }
  for (const b of sol.badges ?? []) {
    if (b.title) included.push({ title: b.title, service_name: "خدمات" });
  }

  return {
    sourceAgency: "snapptrip",
    externalId: String(sol.hotel.id),
    publicId: `${route.orig}-${route.dest}-${sol.hotel.id}`,
    slug: `${route.orig}-${route.dest}-${sol.hotel.id}`,
    title,
    shortDescription: sol.hotel.address ?? null,
    fullDescription: null,
    originCity: route.origName,
    destinationCity: route.destName,
    destinationProvince: route.destProvince,
    destinationZone: route.destZone,
    durationDays: days,
    durationNights: nights,
    priceAmount: priceToman,
    discountedPrice: discountedToman,
    currency: "تومان",
    accommodationType: stars > 0 ? `هتل ${toPersianDigits(stars)} ستاره` : "هتل",
    transportation: "هوایی",
    difficultyLevel: "easy",
    difficultyLabel: "راحت",
    ageGroup: "همه",
    ratingAvg: sol.hotel.rating ? Number(sol.hotel.rating) : null,
    reviewsCount: Number(sol.hotel.reviewCount ?? 0),
    availableSeats: 6,
    isLuxury: stars >= 5,
    isTrusted: true,
    isConfirmedDeparture: true,
    isAvailable: true,
    mealsJson: null,
    badgesJson: JSON.stringify({
      luxury: stars >= 5,
      trusted_organizer: true,
      confirmed_departure: true,
    }),
    categoriesJson: JSON.stringify({
      categories: [sol.isDomestic ? "تور داخلی" : "تور خارجی", "پرواز + هتل"],
    }),
    inclusionsJson: JSON.stringify({ included, excluded: [] }),
    departureDatesJson: JSON.stringify([
      { date: sol.fromDate, available_seats: 6 },
    ]),
    itinerariesJson: null,
    cancellationPolicyJson: null,
    thumbnailUrl,
    sourceUrl: `https://www.snapptrip.com/tour/${route.orig}/${route.dest}?departureDate=${sol.fromDate}&returnDate=${sol.toDate}&passengers=2`,
    syncedAt,
    rawPayloadJson: JSON.stringify({
      hotel: sol.hotel,
      pricing: sol.pricing,
      fromDate: sol.fromDate,
      toDate: sol.toDate,
      airline: sol.departureFlight?.airlineName,
    }),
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
            title: row.title,
            shortDescription: row.shortDescription,
            originCity: row.originCity,
            destinationCity: row.destinationCity,
            destinationProvince: row.destinationProvince,
            destinationZone: row.destinationZone,
            durationDays: row.durationDays,
            durationNights: row.durationNights,
            priceAmount: row.priceAmount,
            discountedPrice: row.discountedPrice,
            accommodationType: row.accommodationType,
            transportation: row.transportation,
            ratingAvg: row.ratingAvg,
            reviewsCount: row.reviewsCount,
            isLuxury: row.isLuxury,
            isAvailable: row.isAvailable,
            inclusionsJson: row.inclusionsJson,
            departureDatesJson: row.departureDatesJson,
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
  const syncedAt = new Date().toISOString();
  const baseDep = addDaysIso(3);
  const baseRet = addDaysIso(7);
  const allRows: NewTourRow[] = [];

  for (const route of ROUTES) {
    try {
      const recs = await postJson<Array<{ departureDate: string; returnDate: string }>>(
        "/recommender/recommendations",
        {
          origin: route.orig,
          destination: route.dest,
          departureDate: baseDep,
          returnDate: baseRet,
          rooms: [{ adultCount: 2, children: [] }],
        },
      );

      const bestDate = recs[0];
      if (!bestDate) {
        console.log(`Skipping ${route.orig} -> ${route.dest} (no available dates)`);
        continue;
      }

      const searchRes = await postJson<{ solutions?: SnappSolution[] }>(
        "/listing/v2/search",
        {
          origin: route.orig,
          destination: route.dest,
          departureDate: bestDate.departureDate,
          returnDate: bestDate.returnDate,
          rooms: [{ adultCount: 2, children: [] }],
          filter: { page_size: 12, sort: "RECOMMENDED" },
        },
      );

      const solutions = searchRes.solutions ?? [];
      const mapped = solutions.map((s) => mapSolutionToRow(s, route, syncedAt));
      if (mapped.length > 0) {
        upsertBatch(mapped);
        allRows.push(...mapped);
      }
      console.log(
        `Synced SnappTrip ${route.origName} -> ${route.destName} (${bestDate.departureDate}): ${mapped.length} packages`,
      );
    } catch (err) {
      console.warn(`Failed route ${route.orig} -> ${route.dest}:`, err);
    }
  }

  const activeIds = allRows.map((r) => r.publicId);
  if (activeIds.length > 0) {
    const deleted = db
      .delete(tours)
      .where(
        and(
          eq(tours.sourceAgency, "snapptrip"),
          notInArray(tours.publicId, activeIds),
          sql`${tours.id} NOT IN (SELECT DISTINCT tour_id FROM affiliate_clicks)`,
        ),
      )
      .run();
    if (deleted.changes > 0) {
      console.log(`Removed ${deleted.changes} stale SnappTrip tours.`);
    }
  }

  console.log(`Done! Total SnappTrip tours synced: ${allRows.length}`);
}

main().catch((err) => {
  console.error("SnappTrip sync failed:", err);
  process.exit(1);
});
