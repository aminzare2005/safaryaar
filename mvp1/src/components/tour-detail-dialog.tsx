"use client";

import { ArrowLeft, Check, MapPin, Minus } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Price } from "@/components/ui/price";
import type { TourCardDTO } from "@/lib/tour-search";
import { faNumber } from "@/lib/utils";

interface TourDetailDialogProps {
  tour: TourCardDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  queryContext: string;
  sessionId: string;
}

export function TourDetailDialog({
  tour,
  open,
  onOpenChange,
  queryContext,
  sessionId,
}: TourDetailDialogProps) {
  if (!tour) return null;

  const goUrl = `/api/go/${tour.id}?q=${encodeURIComponent(queryContext)}&session=${encodeURIComponent(sessionId)}`;
  const agencyLabel =
    tour.sourceAgency === "snapptrip"
      ? "اسنپ‌تریپ"
      : tour.sourceAgency === "dalahoo"
        ? "دالاهو"
        : tour.sourceAgency === "emrooz"
          ? "امروز کجا بریم"
          : "جاباما";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={tour.title}
      description={
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {tour.originCity ?? "نامشخص"} ←{" "}
          {tour.destinationCity ?? tour.destinationProvince ?? tour.destinationZone ?? "مقصد خاص"} (
          {faNumber(tour.durationDays)} روز و {faNumber(tour.durationNights)} شب)
        </span>
      }
      footer={
        <a
          href={goUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
        >
          مشاهده و رزرو در {agencyLabel}
          <ArrowLeft className="size-4" />
        </a>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-field border-line border-border bg-muted/50 p-3">
          <Price
            amount={tour.discountedPrice ?? tour.priceAmount}
            original={
              tour.discountedPrice && tour.discountedPrice < tour.priceAmount
                ? tour.priceAmount
                : undefined
            }
            size="md"
          />
          <div className="flex flex-wrap gap-2">
            {tour.isLuxury && <Badge variant="brand">لوکس</Badge>}
            {tour.isConfirmedDeparture && <Badge variant="success">اجرای قطعی</Badge>}
            {tour.isTrusted && <Badge variant="default">برگزارکننده معتبر</Badge>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-field border-line border-border p-2.5">
            <span className="text-muted-foreground">اقامتگاه: </span>
            <span className="font-medium">{tour.accommodationType ?? "نامشخص"}</span>
          </div>
          <div className="rounded-field border-line border-border p-2.5">
            <span className="text-muted-foreground">حمل‌ونقل: </span>
            <span className="font-medium">{tour.transportation ?? "نامشخص"}</span>
          </div>
          <div className="rounded-field border-line border-border p-2.5">
            <span className="text-muted-foreground">سطح سختی: </span>
            <span className="font-medium">{tour.difficultyLabel ?? "معمولی"}</span>
          </div>
          <div className="rounded-field border-line border-border p-2.5">
            <span className="text-muted-foreground">ظرفیت باقی‌مانده: </span>
            <span className="font-medium">
              {tour.isAvailable ? `${faNumber(tour.availableSeats)} نفر` : "تکمیل ظرفیت"}
            </span>
          </div>
        </div>

        {tour.inclusions?.included && tour.inclusions.included.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground">خدمات شامل تور</h4>
            <ul className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
              {tour.inclusions.included.map((inc, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Check className="mt-0.5 size-3.5 shrink-0 text-success" />
                  <span>{inc.title ?? inc.service_name}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tour.inclusions?.excluded && tour.inclusions.excluded.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground">هزینه‌های بر عهده مسافر</h4>
            <ul className="grid gap-1.5 text-xs text-muted-foreground sm:grid-cols-2">
              {tour.inclusions.excluded.map((exc, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <Minus className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/60" />
                  <span>{exc.title}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tour.itineraries && tour.itineraries.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-foreground">برنامه سفر</h4>
            <div className="space-y-2">
              {tour.itineraries.map((day, idx) => (
                <div
                  key={idx}
                  className="rounded-field border-line border-border bg-card p-3 text-xs leading-6"
                >
                  <p className="font-semibold text-foreground">
                    روز {faNumber(day.day_number ?? idx + 1)}
                    {day.title ? `: ${day.title}` : ""}
                  </p>
                  {day.description && (
                    <p className="mt-1 text-muted-foreground">{day.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
