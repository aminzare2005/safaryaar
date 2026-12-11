import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { affiliateClicks, tours } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const numericId = Number(id);

  const tour = db
    .select()
    .from(tours)
    .where(
      Number.isInteger(numericId) && numericId > 0
        ? or(eq(tours.id, numericId), eq(tours.publicId, id))
        : eq(tours.publicId, id),
    )
    .get();

  if (!tour) {
    return NextResponse.json({ error: "تور مورد نظر یافت نشد" }, { status: 404 });
  }

  const queryContext = req.nextUrl.searchParams.get("q") ?? undefined;
  const sessionId = req.nextUrl.searchParams.get("session") ?? undefined;

  db.insert(affiliateClicks)
    .values({
      tourId: tour.id,
      sourceAgency: tour.sourceAgency,
      publicId: tour.publicId,
      queryContext: queryContext?.slice(0, 500) ?? null,
      sessionId: sessionId?.slice(0, 120) ?? null,
      clickedAt: new Date().toISOString(),
    })
    .run();

  const targetUrl = new URL(tour.sourceUrl);
  targetUrl.searchParams.set(
    "utm_source",
    process.env.AFFILIATE_UTM_SOURCE ?? "safaryar",
  );
  targetUrl.searchParams.set(
    "utm_medium",
    process.env.AFFILIATE_UTM_MEDIUM ?? "ai_search",
  );
  targetUrl.searchParams.set("utm_campaign", "mvp1");

  return NextResponse.redirect(targetUrl.toString(), { status: 302 });
}
