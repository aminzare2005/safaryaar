import { db, sqlite } from "../db";
import { tours, type NewTourRow } from "../db/schema";
import { and, eq, notInArray, sql } from "drizzle-orm";

const BASE = "https://dalahoo.com";

interface ParsedListItem {
  tripId: string;
  groupTitle: string;
  subTitle: string;
  statusText: string;
  statusClass: "green" | "orange";
  durationText: string;
  dateText: string;
  listType: number;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&zwnj;/g, "\u200c")
    .replace(/\s+/g, " ")
    .trim();
}

function toLatinDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

function parseDurationDays(durText: string): { days: number; nights: number } {
  const norm = toLatinDigits(durText);
  if (norm.includes("نیم")) return { days: 1, nights: 0 };
  if (norm.includes("یک")) return { days: 1, nights: 0 };
  const m = norm.match(/(\d+(?:\.\d+)?)/);
  if (m) {
    const num = Math.ceil(Number(m[1]));
    return { days: Math.max(1, num), nights: Math.max(0, num - 1) };
  }
  return { days: 1, nights: 0 };
}

const DEST_MAP: Array<{ keys: string[]; city: string; province: string; zone: string }> = [
  { keys: ["قشم", "هرمز", "هنگام"], city: "قشم", province: "هرمزگان", zone: "جنوب" },
  { keys: ["کیش"], city: "کیش", province: "هرمزگان", zone: "جنوب" },
  { keys: ["چابهار", "بلوچستان", "مکران"], city: "چابهار", province: "سیستان و بلوچستان", zone: "جنوب" },
  { keys: ["بوشهر"], city: "بوشهر", province: "بوشهر", zone: "جنوب" },
  { keys: ["خوزستان", "شوش", "شوشتر", "دزفول"], city: "اهواز", province: "خوزستان", zone: "جنوب" },
  { keys: ["شیراز", "تخت جمشید", "قلات"], city: "شیراز", province: "فارس", zone: "مرکز" },
  { keys: ["اصفهان", "ابیانه", "کاشان", "نصف جهان"], city: "اصفهان", province: "اصفهان", zone: "مرکز" },
  { keys: ["یزد"], city: "یزد", province: "یزد", zone: "مرکز" },
  { keys: ["کویر", "مصر", "مرنجاب", "ابوزیدآباد", "شهداد", "کلوت", "لوت"], city: "کویر", province: "اصفهان", zone: "مرکز" },
  { keys: ["گیلان", "ماسال", "رشت", "لاهیجان", "انزلی", "فومن"], city: "رشت", province: "گیلان", zone: "شمال" },
  { keys: ["مازندران", "سوادکوه", "آلش", "رامسر", "کلاردشت", "چالوس", "نوشهر"], city: "ساری", province: "مازندران", zone: "شمال" },
  { keys: ["کردستان", "اورامانات", "مریوان", "کرمانشاه", "پاوه"], city: "سنندج", province: "کردستان", zone: "غرب" },
  { keys: ["مشهد"], city: "مشهد", province: "خراسان رضوی", zone: "مشهد" },
  { keys: ["استانبول", "وان", "آنتالیا", "ترکیه"], city: "استانبول", province: "ترکیه", zone: "خارجی" },
  { keys: ["دبی", "امارات"], city: "دبی", province: "امارات", zone: "خارجی" },
  { keys: ["مسقط", "عمان"], city: "مسقط", province: "عمان", zone: "خارجی" },
  { keys: ["گرجستان", "تفلیس", "باتومی"], city: "تفلیس", province: "گرجستان", zone: "خارجی" },
  { keys: ["ارمنستان", "ایروان"], city: "ایروان", province: "ارمنستان", zone: "خارجی" },
  { keys: ["روسیه", "مسکو", "سنت پترزبورگ", "شفق قطبی"], city: "مسکو", province: "روسیه", zone: "خارجی" },
  { keys: ["ویتنام"], city: "ویتنام", province: "ویتنام", zone: "خارجی" },
  { keys: ["تایلند", "بانکوک", "پوکت"], city: "بانکوک", province: "تایلند", zone: "خارجی" },
  { keys: ["بالی", "اندونزی"], city: "بالی", province: "اندونزی", zone: "خارجی" },
  { keys: ["مالزی", "سنگاپور"], city: "کوالالامپور", province: "مالزی", zone: "خارجی" },
  { keys: ["سریلانکا"], city: "سریلانکا", province: "سریلانکا", zone: "خارجی" },
  { keys: ["چین", "پکن", "شانگهای"], city: "پکن", province: "چین", zone: "خارجی" },
  { keys: ["ژاپن", "توکیو"], city: "توکیو", province: "ژاپن", zone: "خارجی" },
  { keys: ["هند"], city: "دهلی", province: "هند", zone: "خارجی" },
  { keys: ["برزیل", "ریو"], city: "برزیل", province: "برزیل", zone: "خارجی" },
  { keys: ["آفریقا", "کنیا", "تانزانیا"], city: "آفریقای جنوبی", province: "آفریقا", zone: "خارجی" },
];

function inferLocation(text: string, listType: number) {
  for (const d of DEST_MAP) {
    if (d.keys.some((k) => text.includes(k))) {
      return { city: d.city, province: d.province, zone: d.zone };
    }
  }
  return {
    city: listType === 2 ? "سفر برون‌مرزی" : "ایرانگردی",
    province: listType === 2 ? "خارجی" : "ایران",
    zone: listType === 2 ? "خارجی" : "سایر",
  };
}

function inferAccommodation(text: string): string {
  if (text.includes("بوم‌گردی") || text.includes("بوم گردی") || text.includes("بومگردی")) {
    return "اقامتگاه بوم‌گردی";
  }
  if (text.includes("۵*") || text.includes("5*") || text.includes("5 ستاره") || text.includes("۵ ستاره")) {
    return "هتل ۵ ستاره";
  }
  if (text.includes("4*") || text.includes("۴*") || text.includes("۴ ستاره") || text.includes("4 ستاره")) {
    return "هتل ۴ ستاره";
  }
  if (text.includes("هتل")) return "هتل";
  if (text.includes("کمپ")) return "کمپینگ";
  if (text.includes("ویلا")) return "ویلا";
  return "اقامتگاه منتخب";
}

function inferTransport(text: string): string {
  if (/vip/i.test(text)) return "اتوبوس VIP";
  if (text.includes("هواپیما") || text.includes("پرواز") || text.includes("هوایی")) return "هوایی";
  if (text.includes("قطار") || text.includes("ریلی")) return "ریلی";
  if (text.includes("مینی‌بوس") || text.includes("مینی بوس")) return "مینی‌بوس";
  if (text.includes("اتوبوس")) return "اتوبوس";
  if (text.includes("ون")) return "ون";
  return "توریستی";
}

function parseListPage(html: string, listType: number): ParsedListItem[] {
  const results: ParsedListItem[] = [];
  const blocks = html.split('<div class="each">').slice(1);

  for (const block of blocks) {
    const titleMatch = block.match(/<div class="righttitle">([\s\S]*?)<(?:span class="date_sort"|div class="leftcontent")/);
    const groupTitle = decodeHtml((titleMatch?.[1] ?? "").replace(/<[^>]+>/g, " "));
    if (!groupTitle) continue;

    const rowRegex =
      /<div class="content"[\s\S]*?<a href="trip\.cfm\?id=(\d+)">([\s\S]*?)<\/a>[\s\S]*?<span class="(green|orange)">([^<]+)<\/span>[\s\S]*?<span class="daily_hide">([^<]+)<\/span>[\s\S]*?<span>([^<]+)<\/span>/g;

    let match: RegExpExecArray | null;
    while ((match = rowRegex.exec(block)) !== null) {
      results.push({
        tripId: match[1],
        groupTitle,
        subTitle: decodeHtml(match[2].replace(/<[^>]+>/g, " ")),
        statusClass: match[3] as "green" | "orange",
        statusText: decodeHtml(match[4]),
        durationText: decodeHtml(match[5]),
        dateText: decodeHtml(match[6]),
        listType,
      });
    }
  }

  return results;
}

async function fetchTripDetails(
  item: ParsedListItem,
  syncedAt: string,
): Promise<NewTourRow | null> {
  try {
    const res = await fetch(`${BASE}/trip.cfm?id=${item.tripId}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Extract price in Toman (ignore 0 تومان)
    const priceMatches = [...html.matchAll(/([\d۰-۹,٬]{5,})\s*تومان/g)];
    let priceAmount = 0;
    for (const pm of priceMatches) {
      const n = Number(toLatinDigits(pm[1]).replace(/[,٬\s]/g, ""));
      if (Number.isFinite(n) && n >= 200_000) {
        priceAmount = n;
        break;
      }
    }
    if (priceAmount === 0) return null;

    const imgMatch = html.match(/https:\/\/dalahoo\.com\/mi_ax\/original\/[^"'\s]+/i);
    const thumbnailUrl = imgMatch?.[0] ?? null;

    const { days, nights } = parseDurationDays(item.durationText);
    const mainStart = html.indexOf("<h1");
    const mainHtml = mainStart > -1 ? html.slice(mainStart, mainStart + 10000) : html.slice(0, 6000);
    const mainText = mainHtml.replace(/<[^>]+>/g, " ");
    const titleLoc = inferLocation(`${item.groupTitle} ${item.subTitle}`, item.listType);
    const loc =
      titleLoc.city !== "سفر برون‌مرزی" && titleLoc.city !== "ایرانگردی"
        ? titleLoc
        : inferLocation(mainText, item.listType);
    const combinedText = `${item.groupTitle} ${item.subTitle} ${mainText}`;
    const accommodationType = inferAccommodation(`${item.subTitle} ${combinedText}`);
    const transportation = inferTransport(`${item.subTitle} ${combinedText}`);

    const originCity = combinedText.includes("کرج") && !combinedText.includes("تهران")
      ? "کرج"
      : "تهران";

    const isLuxury =
      accommodationType.includes("۵ ستاره") ||
      /vip|لوکس/i.test(`${item.groupTitle} ${item.subTitle}`);

    return {
      sourceAgency: "dalahoo",
      externalId: item.tripId,
      publicId: item.tripId,
      slug: item.tripId,
      title: item.groupTitle,
      shortDescription: item.subTitle || null,
      fullDescription: null,
      originCity,
      destinationCity: loc.city,
      destinationProvince: loc.province,
      destinationZone: loc.zone,
      durationDays: days,
      durationNights: nights,
      priceAmount,
      discountedPrice: null,
      currency: "تومان",
      accommodationType,
      transportation,
      difficultyLevel: "medium",
      difficultyLabel: "متوسط",
      ageGroup: "همه",
      ratingAvg: null,
      reviewsCount: 0,
      availableSeats: item.statusClass === "green" ? 8 : 3,
      isLuxury,
      isTrusted: true,
      isConfirmedDeparture: true,
      isAvailable: true,
      mealsJson: null,
      badgesJson: JSON.stringify({
        luxury: isLuxury,
        trusted_organizer: true,
        confirmed_departure: true,
      }),
      categoriesJson: JSON.stringify({
        categories: [item.listType === 2 ? "تور خارجی" : "طبیعت‌گردی و ایرانگردی"],
      }),
      inclusionsJson: JSON.stringify({
        included: [{ title: item.subTitle || "خدمات کامل تور", service_name: "خدمات" }],
        excluded: [],
      }),
      departureDatesJson: JSON.stringify([
        { date: item.dateText, available_seats: item.statusClass === "green" ? 8 : 3 },
      ]),
      itinerariesJson: null,
      cancellationPolicyJson: null,
      thumbnailUrl,
      sourceUrl: `${BASE}/trip.cfm?id=${item.tripId}`,
      syncedAt,
      rawPayloadJson: JSON.stringify(item),
    };
  } catch {
    return null;
  }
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
            accommodationType: row.accommodationType,
            transportation: row.transportation,
            availableSeats: row.availableSeats,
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
  const seenGroupTitles = new Set<string>();
  const candidates: ParsedListItem[] = [];

  for (const listType of [3, 2, 1]) {
    try {
      const html = await fetch(`${BASE}/tourlist.cfm?type=${listType}`, {
        signal: AbortSignal.timeout(15000),
      }).then((r) => r.text());

      const parsed = parseListPage(html, listType);
      for (const item of parsed) {
        // Keep one representative departure per unique tour title to avoid duplicate cards
        const dedupKey = `${item.groupTitle}::${item.durationText}`;
        if (!seenGroupTitles.has(dedupKey)) {
          seenGroupTitles.add(dedupKey);
          candidates.push(item);
        }
      }
      console.log(`Dalahoo type=${listType}: parsed ${parsed.length} active departures`);
    } catch (err) {
      console.warn(`Failed Dalahoo type=${listType}:`, err);
    }
  }

  console.log(`Fetching details for ${candidates.length} unique active Dalahoo tours...`);

  const allRows: NewTourRow[] = [];
  const concurrency = 8;
  for (let i = 0; i < candidates.length; i += concurrency) {
    const slice = candidates.slice(i, i + concurrency);
    const results = await Promise.all(slice.map((item) => fetchTripDetails(item, syncedAt)));
    const valid = results.filter((r): r is NewTourRow => r !== null);
    if (valid.length > 0) {
      upsertBatch(valid);
      allRows.push(...valid);
    }
  }

  const activeIds = allRows.map((r) => r.publicId);
  if (activeIds.length > 0) {
    const deleted = db
      .delete(tours)
      .where(
        and(
          eq(tours.sourceAgency, "dalahoo"),
          notInArray(tours.publicId, activeIds),
          sql`${tours.id} NOT IN (SELECT DISTINCT tour_id FROM affiliate_clicks)`,
        ),
      )
      .run();
    if (deleted.changes > 0) {
      console.log(`Removed ${deleted.changes} stale Dalahoo tours.`);
    }
  }

  console.log(`Done! Total Dalahoo tours synced: ${allRows.length}`);
}

main().catch((err) => {
  console.error("Dalahoo sync failed:", err);
  process.exit(1);
});
