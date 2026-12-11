import { NextRequest, NextResponse } from "next/server";
import {
  getFeedFacets,
  queryTourFeed,
  type FeedAgency,
  type FeedSort,
  type FeedStyle,
} from "@/lib/tour-search";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;

  const origin = sp.get("origin") ?? undefined;
  const dest = sp.get("dest") ?? undefined;
  const maxPriceRaw = sp.get("maxPrice");
  const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : undefined;

  const styleRaw = sp.get("style");
  const style: FeedStyle | undefined =
    styleRaw === "luxury" || styleRaw === "eco" || styleRaw === "flight" || styleRaw === "vip"
      ? styleRaw
      : undefined;

  const agencyRaw = sp.get("agency");
  const agency: FeedAgency =
    agencyRaw === "jabama" ||
    agencyRaw === "snapptrip" ||
    agencyRaw === "dalahoo" ||
    agencyRaw === "emrooz"
      ? agencyRaw
      : "all";

  const sortRaw = sp.get("sort");
  const sort: FeedSort =
    sortRaw === "price_asc" || sortRaw === "price_desc" || sortRaw === "rating"
      ? sortRaw
      : "relevance";

  const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
  const limit = Math.min(36, Math.max(1, Number(sp.get("limit") ?? "18") || 18));

  const result = queryTourFeed({
    origin,
    dest,
    maxPrice: maxPrice && Number.isFinite(maxPrice) ? maxPrice : undefined,
    style,
    agency,
    sort,
    page,
    limit,
  });

  const includeFacets = sp.get("facets") === "1";

  return NextResponse.json({
    ...result,
    ...(includeFacets ? { facets: getFeedFacets() } : {}),
  });
}
