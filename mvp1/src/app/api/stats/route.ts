import { NextResponse } from "next/server";
import { db } from "@/db";
import { affiliateClicks } from "@/db/schema";
import { sql } from "drizzle-orm";
import { getDbStats } from "@/lib/tour-search";
import { resolveAIProvider } from "@/lib/ai-provider";

export async function GET() {
  const dbStats = getDbStats();
  const clicksRow = db
    .select({ count: sql<number>`count(*)` })
    .from(affiliateClicks)
    .get();
  const ai = resolveAIProvider();

  return NextResponse.json({
    ...dbStats,
    totalClicks: clicksRow?.count ?? 0,
    aiMode: ai ? `${ai.providerName}:${ai.modelId}` : "fallback-persian-nlp",
  });
}
