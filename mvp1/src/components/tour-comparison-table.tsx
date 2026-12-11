"use client";

import { ArrowLeft, Check, Minus, X } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { TourCardDTO } from "@/lib/tour-search";
import { fa, faNumber, formatToman } from "@/lib/utils";

interface TourComparisonTableProps {
  tours: TourCardDTO[];
  queryContext: string;
  sessionId: string;
  onRemove?: (tourId: number) => void;
}

export function TourComparisonTable({
  tours,
  queryContext,
  sessionId,
  onRemove,
}: TourComparisonTableProps) {
  if (tours.length === 0) return null;

  const formatMeals = (meals: TourCardDTO["meals"]) => {
    if (!meals) return "—";
    if (meals.full_board) return "فول‌بورد (صبحانه، ناهار، شام)";
    const parts: string[] = [];
    if (meals.breakfast) parts.push(`${faNumber(meals.breakfast)} صبحانه`);
    if (meals.lunch) parts.push(`${faNumber(meals.lunch)} ناهار`);
    if (meals.dinner) parts.push(`${faNumber(meals.dinner)} شام`);
    return parts.length > 0 ? parts.join("، ") : "—";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">جدول مقایسه‌ی کنار هم ({faNumber(tours.length)} تور)</h3>
        <span className="text-xs text-muted-foreground">مقایسه قیمت، اقامتگاه، حمل‌ونقل و ظرفیت</span>
      </div>

      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-36">ویژگی</TableHead>
            {tours.map((t, idx) => (
              <TableHead key={t.id} className={idx === 0 ? "bg-secondary/50" : undefined}>
                <div className="flex items-start justify-between gap-2 py-1">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="line-clamp-1 font-semibold text-foreground">{t.title}</span>
                    </div>
                    {idx === 0 && <Badge variant="brand">پیشنهاد اول</Badge>}
                  </div>
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(t.id)}
                      aria-label={`حذف ${t.title} از مقایسه`}
                      className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-control text-muted-foreground hover:bg-accent hover:text-foreground"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              قیمت هر نفر
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell
                key={t.id}
                numeric
                className={idx === 0 ? "bg-secondary/30 font-semibold" : "font-semibold"}
              >
                {formatToman(t.discountedPrice ?? t.priceAmount)}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              مبدا ← مقصد
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.originCity ?? "—"} ← {t.destinationCity ?? t.destinationZone ?? "—"}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              مدت سفر
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} numeric className={idx === 0 ? "bg-secondary/30" : undefined}>
                {faNumber(t.durationDays)} روز و {faNumber(t.durationNights)} شب
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              اقامتگاه
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.accommodationType ?? "—"}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              حمل‌ونقل
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.transportation ?? "—"}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              وعده‌های غذایی
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {formatMeals(t.meals)}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              تور لوکس
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.isLuxury ? (
                  <Check className="size-4 text-brand" aria-label="بله" />
                ) : (
                  <Minus className="size-4 text-muted-foreground/50" aria-label="خیر" />
                )}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              اجرای قطعی
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.isConfirmedDeparture ? (
                  <Check className="size-4 text-success" aria-label="بله" />
                ) : (
                  <Minus className="size-4 text-muted-foreground/50" aria-label="خیر" />
                )}
              </TableCell>
            ))}
          </TableRow>
          <TableRow>
            <TableHead scope="row" className="font-medium text-muted-foreground">
              امتیاز و ظرفیت
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} numeric className={idx === 0 ? "bg-secondary/30" : undefined}>
                {t.ratingAvg ? `${fa(t.ratingAvg.toFixed(1)).replace(".", "٫")} ★` : "—"} •{" "}
                {t.isAvailable && t.availableSeats > 0
                  ? `${faNumber(t.availableSeats)} نفر`
                  : "تکمیل"}
              </TableCell>
            ))}
          </TableRow>
          <TableRow className="hover:bg-transparent">
            <TableHead scope="row" className="font-medium text-muted-foreground">
              رزرو
            </TableHead>
            {tours.map((t, idx) => (
              <TableCell key={t.id} className={idx === 0 ? "bg-secondary/30" : undefined}>
                <a
                  href={`/api/go/${t.id}?q=${encodeURIComponent(queryContext)}&session=${encodeURIComponent(sessionId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-control bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  رزرو
                  <ArrowLeft className="size-3.5" />
                </a>
              </TableCell>
            ))}
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
}
