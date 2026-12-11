import { db, sqlite } from "../db";
import { tours, type NewTourRow } from "../db/schema";
import { and, eq, notInArray, sql } from "drizzle-orm";

const BASE = "https://emroozkojaberim.com";

interface EmroozCard {
  tripId: string;
  title: string;
  durationText: string;
  dateText: string;
  thumbnailUrl: string | null;
  tags: string;
  cat: number;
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
  if (norm.includes("نیم") || norm.includes("یک")) return { days: 1, nights: 0 };
  const m = norm.match(/(\d+(?:\.\d+)?)/);
  if (m) {
    const num = Math.ceil(Number(m[1]));
    return { days: Math.max(1, num), nights: Math.max(0, num - 1) };
  }
  return { days: 1, nights: 0 };
}

const DEST_MAP: Array<{ keys: string[]; city: string; province: string; zone: string }> = [
  { keys: ["قشم", "هرمز", "هنگام", "لارک", "ناز"], city: "قشم", province: "هرمزگان", zone: "جنوب" },
  { keys: ["کیش"], city: "کیش", province: "هرمزگان", zone: "جنوب" },
  { keys: ["چابهار", "بلوچستان", "مکران"], city: "چابهار", province: "سیستان و بلوچستان", zone: "جنوب" },
  { keys: ["بوشهر", "سیراف", "عسلویه", "گناوه"], city: "بوشهر", province: "بوشهر", zone: "جنوب" },
  { keys: ["خوزستان", "شوش", "شوشتر", "دزفول", "اهواز"], city: "اهواز", province: "خوزستان", zone: "جنوب" },
  { keys: ["شیراز", "تخت جمشید", "قلات"], city: "شیراز", province: "فارس", zone: "مرکز" },
  { keys: ["اصفهان", "ابیانه", "کاشان", "نطنز"], city: "اصفهان", province: "اصفهان", zone: "مرکز" },
  { keys: ["یزد", "میبد", "بافق", "ابرکوه"], city: "یزد", province: "یزد", zone: "مرکز" },
  { keys: ["کویر", "مصر", "مرنجاب", "ابوزیدآباد", "شهداد", "کلوت", "لوت", "ورزنه", "متین‌آباد"], city: "کویر", province: "اصفهان", zone: "مرکز" },
  { keys: ["گیلان", "ماسال", "رشت", "لاهیجان", "انزلی", "فومن", "اسالم", "ماسوله"], city: "رشت", province: "گیلان", zone: "شمال" },
  { keys: ["مازندران", "سوادکوه", "آلش", "الندان", "رامسر", "کلاردشت", "چالوس", "نوشهر", "آمل", "نمک‌آبرود", "فیروزکوه", "الیمستان"], city: "ساری", province: "مازندران", zone: "شمال" },
  { keys: ["گرگان", "گلستان", "ترکمن"], city: "گرگان", province: "گلستان", zone: "شمال" },
  { keys: ["کردستان", "اورامانات", "مریوان", "کرمانشاه", "پاوه", "زریوار"], city: "سنندج", province: "کردستان", zone: "غرب" },
  { keys: ["تبریز", "کندوان", "ارسباران", "آذربایجان", "اردبیل", "سرعین"], city: "تبریز", province: "آذربایجان شرقی", zone: "شمال غربی" },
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
  { keys: ["تهران", "دماوند", "لواسان", "فشم", "توچال", "طالقان", "دیزین"], city: "تهران", province: "تهران", zone: "اطراف تهران" },
];

function inferLocation(text: string, cat: number) {
  for (const d of DEST_MAP) {
    if (d.keys.some((k) => text.includes(k))) {
      return { city: d.city, province: d.province, zone: d.zone };
    }
  }
  return {
    city: cat === 3 ? "سفر خارجی" : "ایرانگردی",
    province: cat === 3 ? "خارجی" : "ایران",
    zone: cat === 3 ? "خارجی" : "سایر",
  };
}

function inferAccommodation(text: string): string {
  if (text.includes("بوم‌گردی") || text.includes("بوم گردی") || text.includes("بومگردی")) {
    return "اقامتگاه بوم‌گردی";
  }
  if (text.includes("۵ ستاره") || text.includes("5 ستاره") || text.includes("۵*")) {
    return "هتل ۵ ستاره";
  }
  if (text.includes("۴ ستاره") || text.includes("4 ستاره") || text.includes("۴*")) {
    return "هتل ۴ ستاره";
  }
  if (text.includes("هتل")) return "هتل";
  if (text.includes("کمپ")) return "کمپینگ";
  if (text.includes("ویلا")) return "ویلا";
  return "اقامتگاه منتخب";
}

function inferTransport(text: string): string {
  if (text.includes("هوایی") || text.includes("پرواز") || text.includes("هواپیما")) return "هوایی";
  if (/vip/i.test(text)) return "اتوبوس VIP";
  if (text.includes("قطار") || text.includes("ریلی")) return "ریلی";
  if (text.includes("مینی‌بوس") || text.includes("مینی بوس")) return "مینی‌بوس";
  if (text.includes("اتوبوس")) return "اتوبوس";
  if (text.includes("ون")) return "ون";
  return "توریستی";
}

function parseCategoryPage(html: string, cat: number): EmroozCard[] {
  const cards: EmroozCard[] = [];
  // Main tour cards always have data-tags="..."; popup sub-cards use class="panel no_delay"
  const panels = html.split(/<div class="panel"[^>]*data-tags=/).slice(1);

  for (const rawPanel of panels) {
    const tagsEnd = rawPanel.indexOf(">");
    const tags = tagsEnd > -1 ? rawPanel.slice(0, tagsEnd).replace(/["']/g, "") : "";
    const panel = rawPanel.slice(0, rawPanel.indexOf('<section class="other_trips"') > -1 ? rawPanel.indexOf('<section class="other_trips"') : undefined);

    const idMatch = panel.match(/href="trip\.cfm\?id=(\d+)"/);
    const titleMatch = panel.match(/<h2[^>]*class="[^"]*trip_title[^"]*"[^>]*>([\s\S]*?)<\/h2>/);
    if (!idMatch || !titleMatch) continue;

    const tripId = idMatch[1];
    const title = decodeHtml(titleMatch[1].replace(/<[^>]+>/g, " "));
    if (!title) continue;

    const imgMatch = panel.match(/<img[^>]+src="([^"]*\/mi_ax\/[^"]+)"/i);
    const imgPath = imgMatch?.[1];
    const thumbnailUrl = imgPath
      ? imgPath.startsWith("http")
        ? imgPath
        : `${BASE}${imgPath.startsWith("/") ? "" : "/"}${imgPath}`
      : null;

    const durMatch = panel.match(/fa-calendar-alt"><\/i>\s*([^<]+)<\/span>/);
    const durationText = decodeHtml(durMatch?.[1] ?? "۱ روزه");

    const dateMatch = panel.match(/<span class="item"><span>([^<]+)<\/span><\/span>/);
    const dateText = decodeHtml(dateMatch?.[1] ?? "");

    cards.push({
      tripId,
      title,
      durationText,
      dateText,
      thumbnailUrl,
      tags,
      cat,
    });
  }

  return cards;
}

async function fetchTripDetails(card: EmroozCard, syncedAt: string): Promise<NewTourRow | null> {
  try {
    const res = await fetch(`${BASE}/trip.cfm?id=${card.tripId}`, {
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Check if active (has green "موجود" or orange "محدود" label, or is not explicitly sold out)
    const hasGreen = html.includes("lable green") || html.includes("موجود");
    const hasOrange = html.includes("lable orange") || html.includes("محدود");
    if (!hasGreen && !hasOrange && html.includes("تکمیل ظرفیت")) {
      return null;
    }

    const priceMatches = [...html.matchAll(/([\d۰-۹,٬]{5,})\s*(?:<[^>]+>\s*)*تومان/g)];
    let priceAmount = 0;
    for (const pm of priceMatches) {
      const n = Number(toLatinDigits(pm[1]).replace(/[,٬\s]/g, ""));
      if (Number.isFinite(n) && n >= 200_000) {
        priceAmount = n;
        break;
      }
    }
    if (priceAmount === 0) return null;

    let thumbnailUrl = card.thumbnailUrl;
    if (!thumbnailUrl) {
      const imgMatch = html.match(/(?:https:\/\/emroozkojaberim\.com)?\/?mi_ax\/original\/[^"'\s]+/i);
      if (imgMatch?.[0]) {
        thumbnailUrl = imgMatch[0].startsWith("http")
          ? imgMatch[0]
          : `${BASE}${imgMatch[0].startsWith("/") ? "" : "/"}${imgMatch[0]}`;
      }
    }

    const { days, nights } = parseDurationDays(card.durationText);
    // Strip navbar/header before matching location or specs so menu links (e.g. "کویر") don't pollute location!
    const mainStart = html.indexOf("<h1");
    const mainHtml = mainStart > -1 ? html.slice(mainStart, mainStart + 12000) : html.slice(0, 12000);
    const plainSnippet = mainHtml.replace(/<[^>]+>/g, " ");
    // Match location against tour title FIRST, then main content
    const titleLoc = inferLocation(card.title, card.cat);
    const loc =
      titleLoc.city !== "سفر خارجی" && titleLoc.city !== "ایرانگردی"
        ? titleLoc
        : inferLocation(plainSnippet, card.cat);
    const combinedText = `${card.title} ${plainSnippet}`;
    const accommodationType = inferAccommodation(combinedText);
    const transportation = inferTransport(combinedText);
    const isLuxury =
      /لوکس|vip|۵ ستاره|5 ستاره|۴ ستاره تاپ/i.test(card.title) ||
      accommodationType.includes("۵ ستاره");

    const originCity =
      plainSnippet.includes("حرکت از کرج") && !plainSnippet.includes("تهران")
        ? "کرج"
        : "تهران";

    return {
      sourceAgency: "emrooz",
      externalId: card.tripId,
      publicId: card.tripId,
      slug: card.tripId,
      title: card.title,
      shortDescription: null,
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
      availableSeats: hasGreen ? 8 : 3,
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
        categories: [card.cat === 3 ? "تور خارجی" : "طبیعت‌گردی و ایرانگردی"],
      }),
      inclusionsJson: null,
      departureDatesJson: card.dateText
        ? JSON.stringify([{ date: card.dateText, available_seats: hasGreen ? 8 : 3 }])
        : null,
      itinerariesJson: null,
      cancellationPolicyJson: null,
      thumbnailUrl,
      sourceUrl: `${BASE}/trip.cfm?id=${card.tripId}`,
      syncedAt,
      rawPayloadJson: JSON.stringify(card),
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
  const seenIds = new Set<string>();
  const cards: EmroozCard[] = [];

  for (const cat of [2, 1, 3, 4]) {
    try {
      const html = await fetch(`${BASE}/tourlist.cfm?cat=${cat}`, {
        signal: AbortSignal.timeout(15000),
      }).then((r) => r.text());

      const parsed = parseCategoryPage(html, cat);
      for (const c of parsed) {
        if (!seenIds.has(c.tripId)) {
          seenIds.add(c.tripId);
          cards.push(c);
        }
      }
      console.log(`Emrooz cat=${cat}: found ${parsed.length} tour groups`);
    } catch (err) {
      console.warn(`Failed Emrooz cat=${cat}:`, err);
    }
  }

  console.log(`Fetching details for ${cards.length} unique emroozkojaberim tours...`);

  const allRows: NewTourRow[] = [];
  const concurrency = 8;
  for (let i = 0; i < cards.length; i += concurrency) {
    const slice = cards.slice(i, i + concurrency);
    const results = await Promise.all(slice.map((c) => fetchTripDetails(c, syncedAt)));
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
          eq(tours.sourceAgency, "emrooz"),
          notInArray(tours.publicId, activeIds),
          sql`${tours.id} NOT IN (SELECT DISTINCT tour_id FROM affiliate_clicks)`,
        ),
      )
      .run();
    if (deleted.changes > 0) {
      console.log(`Removed ${deleted.changes} stale emrooz tours.`);
    }
  }

  console.log(`Done! Total emroozkojaberim tours synced: ${allRows.length}`);
}

main().catch((err) => {
  console.error("Emrooz sync failed:", err);
  process.exit(1);
});
