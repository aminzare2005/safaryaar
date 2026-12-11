import { z } from "zod";
import { db } from "@/db";
import { tours, type TourRow } from "@/db/schema";
import { and, desc, eq, gte, like, lte, or, sql, type SQL } from "drizzle-orm";

export const tourSearchCriteriaSchema = z.object({
  originCity: z.string().optional().describe("شهر مبدا حرکت، مثلاً تهران، اصفهان، شیراز"),
  destinationQuery: z
    .string()
    .optional()
    .describe("مقصد یا استان یا منطقه سفر، مثلاً قشم، کیش، خوزستان، جنوب، شمال، کویر، ماسال"),
  maxPriceToman: z.number().optional().describe("حداکثر بودجه به تومان"),
  minPriceToman: z.number().optional().describe("حداقل بودجه به تومان"),
  minDays: z.number().optional().describe("حداقل تعداد روز تور"),
  maxDays: z.number().optional().describe("حداکثر تعداد روز تور"),
  accommodationType: z
    .string()
    .optional()
    .describe("نوع اقامتگاه مثل هتل، بوم‌گردی، ویلا، کمپینگ"),
  transportation: z
    .string()
    .optional()
    .describe("نوع حمل‌ونقل مثل اتوبوس VIP، هوایی، ریلی، وسیله شخصی"),
  isLuxury: z.boolean().optional().describe("آیا کاربر تور لوکس یا ویژه می‌خواهد؟"),
  onlyAvailable: z
    .boolean()
    .optional()
    .default(true)
    .describe("فقط تورهای دارای ظرفیت فعال"),
  confirmedDeparture: z.boolean().optional().describe("فقط تورهای با اجرای قطعی"),
  keywords: z
    .array(z.string())
    .optional()
    .describe("کلمات کلیدی تکمیلی مثل ساحلی، کویر، غواصی، جنگل، بومی، تاریخی"),
  sortBy: z
    .enum(["relevance", "price_asc", "price_desc", "rating"])
    .optional()
    .default("relevance")
    .describe("ترتیب مرتب‌سازی نتایج: مرتبط‌ترین، ارزان‌ترین، گران‌ترین یا بالاترین امتیاز"),
  sourceAgency: z
    .enum(["jabama", "snapptrip"])
    .optional()
    .describe("فیلتر پلتفرم منبع در صورت درخواست صریح کاربر"),
  limit: z.number().min(1).max(12).optional().default(9),
});

export type TourSearchCriteria = z.infer<typeof tourSearchCriteriaSchema>;

export interface TourCardDTO {
  id: number;
  publicId: string;
  sourceAgency: string;
  title: string;
  originCity: string | null;
  destinationCity: string | null;
  destinationProvince: string | null;
  destinationZone: string | null;
  durationDays: number;
  durationNights: number;
  priceAmount: number;
  discountedPrice: number | null;
  currency: string;
  accommodationType: string | null;
  transportation: string | null;
  difficultyLabel: string | null;
  ageGroup: string | null;
  ratingAvg: number | null;
  reviewsCount: number;
  availableSeats: number;
  isLuxury: boolean;
  isTrusted: boolean;
  isConfirmedDeparture: boolean;
  isAvailable: boolean;
  meals: { breakfast?: number; lunch?: number; dinner?: number; full_board?: boolean } | null;
  nextDepartureDate: string | null;
  inclusions: {
    included?: Array<{ title?: string; service_name?: string }>;
    excluded?: Array<{ title?: string }>;
  } | null;
  itineraries: Array<{ day_number?: number; title?: string; description?: string }> | null;
  thumbnailUrl: string | null;
  sourceUrl: string;
  matchScore: number;
}

export interface TourSearchResult {
  tours: TourCardDTO[];
  totalCandidates: number;
  relaxed: boolean;
  appliedCriteria: TourSearchCriteria;
}

function safeJsonParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function mapRowToDTO(row: TourRow, matchScore = 0): TourCardDTO {
  const meals = safeJsonParse<TourCardDTO["meals"]>(row.mealsJson);
  const inclusions = safeJsonParse<TourCardDTO["inclusions"]>(row.inclusionsJson);
  const itineraries = safeJsonParse<TourCardDTO["itineraries"]>(row.itinerariesJson);
  const departures = safeJsonParse<Array<{ date?: string; available_seats?: number }>>(
    row.departureDatesJson,
  );
  const nextDep =
    departures?.find((d) => (d.available_seats ?? 0) > 0)?.date ?? departures?.[0]?.date ?? null;

  return {
    id: row.id,
    publicId: row.publicId,
    sourceAgency: row.sourceAgency,
    title: row.title,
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
    difficultyLabel: row.difficultyLabel,
    ageGroup: row.ageGroup,
    ratingAvg: row.ratingAvg,
    reviewsCount: row.reviewsCount,
    availableSeats: row.availableSeats,
    isLuxury: row.isLuxury,
    isTrusted: row.isTrusted,
    isConfirmedDeparture: row.isConfirmedDeparture,
    isAvailable: row.isAvailable,
    meals,
    nextDepartureDate: nextDep,
    inclusions,
    itineraries,
    thumbnailUrl: row.thumbnailUrl,
    sourceUrl: row.sourceUrl,
    matchScore,
  };
}

const DESTINATION_SYNONYMS: Record<string, string[]> = {
  جنوب: ["جنوب", "قشم", "کیش", "هرمز", "هنگام", "چابهار", "خوزستان", "شوش", "دزفول", "بوشهر", "بندرعباس", "هرمزگان"],
  شمال: ["شمال", "گیلان", "مازندران", "گلستان", "ماسال", "رشت", "رامسر", "کلاردشت", "سوادکوه", "آمل", "لاهیجان", "انزلی"],
  کویر: ["کویر", "مصر", "مرنجاب", "شهداد", "کلوت", "ورزنه", "متین‌آباد", "یزد", "کرمان"],
  خوزستان: ["خوزستان", "شوش", "شوشتر", "دزفول", "اهواز", "تاف"],
  قشم: ["قشم", "هرمز", "هنگام", "ناز"],
  لوت: ["کلوت", "شهداد", "لوت", "کرمان"],
  ترکیه: ["ترکیه", "استانبول", "آنتالیا", "وان"],
  خارجی: ["خارجی", "ترکیه", "استانبول", "دبی", "امارات"],
};

function buildWhereConditions(criteria: TourSearchCriteria, strictAvailability: boolean): SQL[] {
  const conditions: SQL[] = [];

  if (strictAvailability && criteria.onlyAvailable !== false) {
    conditions.push(eq(tours.isAvailable, true));
  }
  if (criteria.sourceAgency) {
    conditions.push(eq(tours.sourceAgency, criteria.sourceAgency));
  }
  if (criteria.originCity) {
    conditions.push(like(tours.originCity, `%${criteria.originCity.trim()}%`));
  }
  if (criteria.destinationQuery) {
    const q = criteria.destinationQuery.trim();
    const terms = DESTINATION_SYNONYMS[q] ?? [q];
    const destOrs: SQL[] = [];
    for (const term of terms) {
      const p = `%${term}%`;
      destOrs.push(
        like(tours.title, p),
        like(tours.destinationCity, p),
        like(tours.destinationProvince, p),
        like(tours.destinationZone, p),
      );
    }
    if (destOrs.length > 0) {
      conditions.push(or(...destOrs)!);
    }
  }
  if (criteria.maxPriceToman && criteria.maxPriceToman > 0) {
    conditions.push(lte(tours.priceAmount, criteria.maxPriceToman));
  }
  if (criteria.minPriceToman && criteria.minPriceToman > 0) {
    conditions.push(gte(tours.priceAmount, criteria.minPriceToman));
  }
  if (criteria.minDays && criteria.minDays > 0) {
    conditions.push(gte(tours.durationDays, criteria.minDays));
  }
  if (criteria.maxDays && criteria.maxDays > 0) {
    conditions.push(lte(tours.durationDays, criteria.maxDays));
  }
  if (criteria.accommodationType) {
    const acc = criteria.accommodationType.trim();
    if (acc.includes("خاص") || acc.includes("بوتیک") || acc.includes("بوم")) {
      conditions.push(
        or(
          like(tours.accommodationType, "%بوم%"),
          like(tours.accommodationType, "%ویلا%"),
          like(tours.accommodationType, "%هتل%"),
        )!,
      );
    } else {
      conditions.push(like(tours.accommodationType, `%${acc}%`));
    }
  }
  if (criteria.transportation) {
    const tr = criteria.transportation.trim();
    conditions.push(like(tours.transportation, `%${tr}%`));
  }
  if (criteria.isLuxury) {
    conditions.push(eq(tours.isLuxury, true));
  }
  if (criteria.confirmedDeparture) {
    conditions.push(eq(tours.isConfirmedDeparture, true));
  }

  return conditions;
}

function scoreTour(row: TourRow, criteria: TourSearchCriteria): number {
  let score = 0;
  if (row.isAvailable) score += 35;
  if (row.availableSeats > 0) score += 10;
  if (row.isLuxury) score += criteria.isLuxury ? 30 : 12;
  if (row.isConfirmedDeparture) score += 15;
  if (row.isTrusted) score += 10;
  if (row.ratingAvg) score += row.ratingAvg * 4;
  if (row.reviewsCount > 0) score += Math.min(row.reviewsCount, 30) * 0.3;

  const haystack = [
    row.title,
    row.destinationCity,
    row.destinationProvince,
    row.destinationZone,
    row.accommodationType,
    row.transportation,
    row.inclusionsJson,
  ]
    .filter(Boolean)
    .join(" ");

  if (criteria.keywords?.length) {
    for (const kw of criteria.keywords) {
      if (kw && haystack.includes(kw)) score += 14;
    }
  }
  if (criteria.destinationQuery && haystack.includes(criteria.destinationQuery)) {
    score += 18;
  }
  if (criteria.accommodationType && row.accommodationType?.includes(criteria.accommodationType)) {
    score += 12;
  }
  if (criteria.transportation && row.transportation?.includes(criteria.transportation)) {
    score += 12;
  }

  return Math.round(score * 10) / 10;
}

export function searchToursInDb(rawCriteria: Partial<TourSearchCriteria>): TourSearchResult {
  const criteria = tourSearchCriteriaSchema.parse(rawCriteria);
  const limit = criteria.limit ?? 6;

  let conditions = buildWhereConditions(criteria, true);
  let rows = db
    .select()
    .from(tours)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(tours.isAvailable), desc(tours.isLuxury), desc(tours.ratingAvg))
    .limit(60)
    .all();

  let relaxed = false;

  // Relaxation 1: include unavailable tours if strict search found nothing
  if (rows.length === 0 && criteria.onlyAvailable !== false) {
    relaxed = true;
    conditions = buildWhereConditions(criteria, false);
    rows = db
      .select()
      .from(tours)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(tours.isLuxury), desc(tours.ratingAvg))
      .limit(60)
      .all();
  }

  // Relaxation 2: drop luxury/accommodation/transportation constraints if still empty
  if (rows.length === 0 && (criteria.isLuxury || criteria.accommodationType || criteria.transportation)) {
    relaxed = true;
    const broader: TourSearchCriteria = {
      ...criteria,
      isLuxury: undefined,
      accommodationType: undefined,
      transportation: undefined,
    };
    conditions = buildWhereConditions(broader, false);
    rows = db
      .select()
      .from(tours)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(tours.isAvailable), desc(tours.isLuxury), desc(tours.ratingAvg))
      .limit(60)
      .all();
  }

  // Relaxation 3: fallback to destination or top luxury available tours
  if (rows.length === 0) {
    relaxed = true;
    rows = db
      .select()
      .from(tours)
      .where(eq(tours.isAvailable, true))
      .orderBy(desc(tours.isLuxury), desc(tours.ratingAvg))
      .limit(20)
      .all();
  }

  const sorted = rows
    .map((r) => ({ row: r, score: scoreTour(r, criteria) }))
    .sort((a, b) => {
      if (criteria.sortBy === "price_asc") {
        const pa = a.row.discountedPrice ?? a.row.priceAmount;
        const pb = b.row.discountedPrice ?? b.row.priceAmount;
        if (a.row.isAvailable !== b.row.isAvailable) return a.row.isAvailable ? -1 : 1;
        return pa - pb;
      }
      if (criteria.sortBy === "price_desc") {
        const pa = a.row.discountedPrice ?? a.row.priceAmount;
        const pb = b.row.discountedPrice ?? b.row.priceAmount;
        if (a.row.isAvailable !== b.row.isAvailable) return a.row.isAvailable ? -1 : 1;
        return pb - pa;
      }
      if (criteria.sortBy === "rating") {
        if (a.row.isAvailable !== b.row.isAvailable) return a.row.isAvailable ? -1 : 1;
        return (b.row.ratingAvg ?? 0) - (a.row.ratingAvg ?? 0);
      }
      return b.score - a.score;
    });

  // Interleave top results across agencies when relevance sorting & no agency filter is set
  let finalItems = sorted;
  if (!criteria.sourceAgency && criteria.sortBy === "relevance") {
    const jabama = sorted.filter((x) => x.row.sourceAgency === "jabama");
    const snapp = sorted.filter((x) => x.row.sourceAgency === "snapptrip");
    if (jabama.length > 0 && snapp.length > 0) {
      const mixed: typeof sorted = [];
      const maxLen = Math.max(jabama.length, snapp.length);
      for (let i = 0; i < maxLen; i++) {
        if (i < jabama.length) mixed.push(jabama[i]);
        if (i < snapp.length) mixed.push(snapp[i]);
      }
      finalItems = mixed;
    }
  }

  const scored = finalItems
    .slice(0, limit)
    .map((item) => mapRowToDTO(item.row, item.score));

  return {
    tours: scored,
    totalCandidates: rows.length,
    relaxed,
    appliedCriteria: criteria,
  };
}

const PERSIAN_DIGITS_MAP: Record<string, string> = {
  "۰": "0",
  "۱": "1",
  "۲": "2",
  "۳": "3",
  "۴": "4",
  "۵": "5",
  "۶": "6",
  "۷": "7",
  "۸": "8",
  "۹": "9",
};

function toLatinDigits(text: string): string {
  return text.replace(/[۰-۹]/g, (d) => PERSIAN_DIGITS_MAP[d] ?? d);
}

const PERSIAN_NUMBER_WORDS: Record<string, number> = {
  یک: 1,
  یه: 1,
  دو: 2,
  سه: 3,
  چهار: 4,
  پنج: 5,
  شش: 6,
  هفت: 7,
  هشت: 8,
  نه: 9,
  ده: 10,
};

const ORIGIN_CITIES = [
  "تهران",
  "شیراز",
  "اصفهان",
  "مشهد",
  "تبریز",
  "کرج",
  "رشت",
  "قم",
  "کرمان",
  "یزد",
  "اهواز",
  "بندرعباس",
  "بوشهر",
  "زنجان",
  "قزوین",
  "گرگان",
  "آمل",
  "چابهار",
  "چالوس",
];

const DEST_CITIES = [
  "قشم",
  "کیش",
  "هرمز",
  "هنگام",
  "چابهار",
  "خوزستان",
  "شوش",
  "شوشتر",
  "دزفول",
  "بوشهر",
  "بندرعباس",
  "شیراز",
  "اصفهان",
  "یزد",
  "کرمان",
  "طبس",
  "شهداد",
  "کلوت",
  "لوت",
  "کویر",
  "ماسال",
  "رشت",
  "گیلان",
  "مازندران",
  "کلاردشت",
  "رامسر",
  "سوادکوه",
  "لاهیجان",
  "انزلی",
  "تبریز",
  "مشهد",
  "استانبول",
  "ترکیه",
  "دبی",
  "خارجی",
  "کردستان",
  "اورامانات",
  "جنوب",
  "شمال",
  "غرب",
  "مرکز",
];

/**
 * استخراج ساختاریافته پارامترهای جستجو از متن فارسی (Fallback وقتی کلید LLM تنظیم نشده).
 */
export function extractCriteriaFromPersianText(
  text: string,
  previousCriteria?: TourSearchCriteria,
): TourSearchCriteria {
  const normalized = toLatinDigits(text).trim();
  const criteria: TourSearchCriteria = {
    onlyAvailable: true,
    limit: 6,
    sortBy: "relevance",
  };

  let textForDestination = normalized;

  // 1. Origin city detection (supports "از مبدا شیراز", "مبدا شیراز", "حرکت از شیراز", "از شیراز")
  const originPattern = new RegExp(
    `(?:از\\s+مبد[اأآ]|مبد[اأآ]|حرکت\\s+از|پرواز\\s+از|از\\s+شهر|از)\\s*:?\\s*(${ORIGIN_CITIES.join("|")})`,
  );
  const originMatch = normalized.match(originPattern);
  if (originMatch) {
    criteria.originCity = originMatch[1];
    // Remove matched origin phrase so the origin city isn't also mistaken for destination
    textForDestination = normalized.replace(originMatch[0], " ");
  }

  // 2. Explicit destination phrasing first ("به قشم", "مقصد کیش", "تور شمال")
  const explicitDestPattern = new RegExp(
    `(?:به\\s+مقصد|مقصد|به\\s+سمت|به|سمت)\\s*:?\\s*(${DEST_CITIES.join("|")})`,
  );
  const explicitDestMatch = textForDestination.match(explicitDestPattern);
  if (explicitDestMatch) {
    criteria.destinationQuery = explicitDestMatch[1];
  } else {
    for (const dest of DEST_CITIES) {
      if (textForDestination.includes(dest)) {
        criteria.destinationQuery = dest;
        break;
      }
    }
  }

  // 3. Days: "4 روزه", "چهار روزه", "آخر هفته"
  const daysDigitMatch = normalized.match(/(\d+)\s*روز/);
  const daysWordMatch = normalized.match(
    new RegExp(`(${Object.keys(PERSIAN_NUMBER_WORDS).join("|")})\\s*روز`),
  );
  if (daysDigitMatch) {
    const d = Number(daysDigitMatch[1]);
    if (d > 0 && d <= 30) {
      criteria.minDays = Math.max(1, d - 1);
      criteria.maxDays = d + 1;
    }
  } else if (daysWordMatch) {
    const d = PERSIAN_NUMBER_WORDS[daysWordMatch[1]];
    if (d) {
      criteria.minDays = Math.max(1, d - 1);
      criteria.maxDays = d + 1;
    }
  } else if (normalized.includes("آخر هفته") || normalized.includes("تعطیلات")) {
    criteria.minDays = 1;
    criteria.maxDays = 4;
  }

  // 4. Budget: "تا 30 میلیون", "زیر 25 میلیون", "حداکثر 20 تومن"
  const budgetMatch = normalized.match(/(?:تا|زیر|حداکثر|بودجه|سقف)\s*(\d+)\s*(?:میلیون|تومن|تومان)?/);
  if (budgetMatch) {
    const val = Number(budgetMatch[1]);
    if (val > 0) {
      criteria.maxPriceToman = val < 1000 ? val * 1_000_000 : val;
    }
  }

  // 5. Transportation
  if (/vip|وی[\u200c\s]?آی[\u200c\s]?پی/i.test(normalized)) {
    criteria.transportation = "اتوبوس VIP";
  } else if (normalized.includes("هوایی") || normalized.includes("پرواز") || normalized.includes("هواپیما")) {
    criteria.transportation = "هوایی";
  } else if (normalized.includes("قطار") || normalized.includes("ریلی")) {
    criteria.transportation = "ریلی";
  } else if (normalized.includes("اتوبوس")) {
    criteria.transportation = "اتوبوس";
  }

  // 6. Accommodation
  if (normalized.includes("بوم‌گردی") || normalized.includes("بومگردی") || normalized.includes("بوم گردی")) {
    criteria.accommodationType = "بوم‌گردی";
  } else if (normalized.includes("ویلا")) {
    criteria.accommodationType = "ویلا";
  } else if (normalized.includes("هتل")) {
    criteria.accommodationType = "هتل";
  } else if (normalized.includes("کمپ")) {
    criteria.accommodationType = "کمپ";
  } else if (normalized.includes("اقامتگاه خاص") || normalized.includes("خاص")) {
    criteria.accommodationType = "خاص";
  }

  // 7. Luxury / Confirmed / Sort hints
  if (
    normalized.includes("لوکس") ||
    normalized.includes("لاکچری") ||
    /vip/i.test(normalized) ||
    normalized.includes("۵ ستاره") ||
    normalized.includes("5 ستاره")
  ) {
    criteria.isLuxury = true;
  }
  if (normalized.includes("قطعی")) {
    criteria.confirmedDeparture = true;
  }
  if (normalized.includes("ارزان") || normalized.includes("ارزون") || normalized.includes("اقتصادی")) {
    criteria.sortBy = "price_asc";
  } else if (normalized.includes("گران") || normalized.includes("گرون")) {
    criteria.sortBy = "price_desc";
  } else if (normalized.includes("بهترین") || normalized.includes("امتیاز") || normalized.includes("محبوب")) {
    criteria.sortBy = "rating";
  }

  if (normalized.includes("اسنپ‌تریپ") || normalized.includes("اسنپ تریپ")) {
    criteria.sourceAgency = "snapptrip";
  } else if (normalized.includes("جاباما")) {
    criteria.sourceAgency = "jabama";
  }

  // 8. Keywords
  const kws: string[] = [];
  for (const k of ["ساحلی", "جنگل", "طبیعت", "تاریخی", "غواصی", "آفرود", "عکاسی", "نوروز", "پاییز", "یلدا", "شهابی"]) {
    if (normalized.includes(k)) kws.push(k);
  }
  if (kws.length > 0) criteria.keywords = kws;

  // 9. Merge with previous context if this looks like a short follow-up refinement
  const isFollowUp =
    previousCriteria &&
    !criteria.originCity &&
    !criteria.destinationQuery &&
    normalized.length < 60;

  if (isFollowUp && previousCriteria) {
    return {
      ...previousCriteria,
      ...Object.fromEntries(
        Object.entries(criteria).filter(([, v]) => v !== undefined),
      ),
    } as TourSearchCriteria;
  }

  return criteria;
}

export function getDbStats() {
  const totalRow = db.select({ count: sql<number>`count(*)` }).from(tours).get();
  const availRow = db
    .select({ count: sql<number>`count(*)` })
    .from(tours)
    .where(eq(tours.isAvailable, true))
    .get();
  const luxuryRow = db
    .select({ count: sql<number>`count(*)` })
    .from(tours)
    .where(eq(tours.isLuxury, true))
    .get();
  return {
    totalTours: totalRow?.count ?? 0,
    availableTours: availRow?.count ?? 0,
    luxuryTours: luxuryRow?.count ?? 0,
  };
}

export type FeedStyle = "luxury" | "eco" | "flight" | "vip";
export type FeedAgency = "all" | "jabama" | "snapptrip" | "dalahoo" | "emrooz";
export type FeedSort = "relevance" | "price_asc" | "price_desc" | "rating";

export interface FeedFilterParams {
  origin?: string;
  dest?: string;
  maxPrice?: number;
  style?: FeedStyle;
  agency?: FeedAgency;
  sort?: FeedSort;
  page?: number;
  limit?: number;
}

export interface FeedFacets {
  origins: Array<{ name: string; count: number }>;
  destinations: Array<{ name: string; count: number }>;
  agencies: { jabama: number; snapptrip: number; dalahoo: number; emrooz: number };
}

export interface FeedQueryResult {
  tours: TourCardDTO[];
  total: number;
  page: number;
  hasMore: boolean;
}

export function getFeedFacets(): FeedFacets {
  const originRows = db
    .select({
      name: tours.originCity,
      count: sql<number>`count(*)`,
    })
    .from(tours)
    .where(and(eq(tours.isAvailable, true), sql`${tours.originCity} IS NOT NULL`))
    .groupBy(tours.originCity)
    .orderBy(desc(sql`count(*)`))
    .limit(12)
    .all();

  const destRows = db
    .select({
      name: tours.destinationCity,
      count: sql<number>`count(*)`,
    })
    .from(tours)
    .where(and(eq(tours.isAvailable, true), sql`${tours.destinationCity} IS NOT NULL`))
    .groupBy(tours.destinationCity)
    .orderBy(desc(sql`count(*)`))
    .limit(16)
    .all();

  const agencyRows = db
    .select({
      agency: tours.sourceAgency,
      count: sql<number>`count(*)`,
    })
    .from(tours)
    .where(eq(tours.isAvailable, true))
    .groupBy(tours.sourceAgency)
    .all();

  let jabama = 0;
  let snapptrip = 0;
  let dalahoo = 0;
  let emrooz = 0;
  for (const r of agencyRows) {
    if (r.agency === "jabama") jabama = r.count;
    if (r.agency === "snapptrip") snapptrip = r.count;
    if (r.agency === "dalahoo") dalahoo = r.count;
    if (r.agency === "emrooz") emrooz = r.count;
  }

  return {
    origins: originRows
      .filter((r): r is { name: string; count: number } => Boolean(r.name))
      .map((r) => ({ name: r.name, count: r.count })),
    destinations: destRows
      .filter((r): r is { name: string; count: number } => Boolean(r.name))
      .map((r) => ({ name: r.name, count: r.count })),
    agencies: { jabama, snapptrip, dalahoo, emrooz },
  };
}

export function queryTourFeed(params: FeedFilterParams): FeedQueryResult {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(36, Math.max(1, params.limit ?? 18));
  const sort: FeedSort = params.sort ?? "relevance";

  const conditions: SQL[] = [eq(tours.isAvailable, true)];

  if (params.origin?.trim()) {
    conditions.push(like(tours.originCity, `%${params.origin.trim()}%`));
  }

  if (params.dest?.trim()) {
    const q = params.dest.trim();
    const terms = DESTINATION_SYNONYMS[q] ?? [q];
    const destOrs: SQL[] = [];
    for (const term of terms) {
      const p = `%${term}%`;
      destOrs.push(
        like(tours.title, p),
        like(tours.destinationCity, p),
        like(tours.destinationProvince, p),
        like(tours.destinationZone, p),
      );
    }
    if (destOrs.length > 0) conditions.push(or(...destOrs)!);
  }

  if (params.maxPrice && params.maxPrice > 0) {
    conditions.push(
      sql`COALESCE(${tours.discountedPrice}, ${tours.priceAmount}) <= ${params.maxPrice}`,
    );
  }

  if (params.agency && params.agency !== "all") {
    conditions.push(eq(tours.sourceAgency, params.agency));
  }

  if (params.style === "luxury") {
    conditions.push(eq(tours.isLuxury, true));
  } else if (params.style === "eco") {
    conditions.push(like(tours.accommodationType, "%بوم%"));
  } else if (params.style === "flight") {
    conditions.push(like(tours.transportation, "%هوایی%"));
  } else if (params.style === "vip") {
    conditions.push(like(tours.transportation, "%VIP%"));
  }

  const allMatching = db
    .select()
    .from(tours)
    .where(and(...conditions))
    .all();

  const total = allMatching.length;

  const scored = allMatching.map((r) => ({
    row: r,
    score: scoreTour(r, {
      onlyAvailable: true,
      limit,
      sortBy: sort,
      destinationQuery: params.dest,
      isLuxury: params.style === "luxury",
    }),
  }));

  scored.sort((a, b) => {
    const pa = a.row.discountedPrice ?? a.row.priceAmount;
    const pb = b.row.discountedPrice ?? b.row.priceAmount;
    if (sort === "price_asc") return pa - pb;
    if (sort === "price_desc") return pb - pa;
    if (sort === "rating") return (b.row.ratingAvg ?? 0) - (a.row.ratingAvg ?? 0);
    return b.score - a.score;
  });

  let ordered = scored;
  if (sort === "relevance" && (!params.agency || params.agency === "all")) {
    const buckets = [
      scored.filter((x) => x.row.sourceAgency === "jabama"),
      scored.filter((x) => x.row.sourceAgency === "snapptrip"),
      scored.filter((x) => x.row.sourceAgency === "dalahoo"),
      scored.filter((x) => x.row.sourceAgency === "emrooz"),
    ].filter((b) => b.length > 0);

    if (buckets.length > 1) {
      const mixed: typeof scored = [];
      const maxLen = Math.max(...buckets.map((b) => b.length));
      for (let i = 0; i < maxLen; i++) {
        for (const b of buckets) {
          if (i < b.length) mixed.push(b[i]);
        }
      }
      ordered = mixed;
    }
  }

  const start = (page - 1) * limit;
  const sliced = ordered.slice(start, start + limit);

  return {
    tours: sliced.map((item) => mapRowToDTO(item.row, item.score)),
    total,
    page,
    hasMore: start + sliced.length < total,
  };
}
