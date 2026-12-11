import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { tours } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { mapRowToDTO } from "@/lib/tour-search";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const numericId = Number(id);

  const row = db
    .select()
    .from(tours)
    .where(
      Number.isInteger(numericId) && numericId > 0
        ? or(eq(tours.id, numericId), eq(tours.publicId, id))
        : eq(tours.publicId, id),
    )
    .get();

  if (!row) {
    return NextResponse.json({ error: "تور یافت نشد" }, { status: 404 });
  }

  return NextResponse.json({
    tour: mapRowToDTO(row),
    shortDescription: row.shortDescription,
    fullDescription: row.fullDescription,
    cancellationPolicy: row.cancellationPolicyJson
      ? JSON.parse(row.cancellationPolicyJson)
      : null,
  });
}
