"use client";

import * as React from "react";
import { ArrowLeft, Calendar, MapPin, Mountain, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import type { TourCardDTO } from "@/lib/tour-search";
import { fa, faNumber } from "@/lib/utils";

interface TourCardProps {
  tour: TourCardDTO;
  queryContext: string;
  sessionId: string;
  onInspect: (tour: TourCardDTO) => void;
}

export function TourCard({ tour, queryContext, sessionId, onInspect }: TourCardProps) {
  const [imgError, setImgError] = React.useState(false);
  const effectivePrice = tour.discountedPrice ?? tour.priceAmount;
  const originalPrice =
    tour.discountedPrice && tour.discountedPrice < tour.priceAmount ? tour.priceAmount : undefined;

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
    <Card className="group flex h-full flex-col overflow-hidden transition-colors duration-(--motion) ease-motion hover:border-foreground/30">
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden border-b border-border bg-muted">
        {tour.thumbnailUrl && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tour.thumbnailUrl}
            alt={tour.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="size-full object-cover transition-transform duration-300 ease-motion group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-secondary via-muted to-secondary/60 px-4 text-center text-muted-foreground">
            <Mountain className="size-7 text-muted-foreground/65" strokeWidth={1.35} />
            <span className="line-clamp-1 text-xs font-medium text-foreground/70">
              {tour.destinationCity ?? tour.destinationZone ?? tour.title}
            </span>
          </div>
        )}

        {tour.ratingAvg != null && tour.ratingAvg > 0 && (
          <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-control border-line border-border bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground backdrop-blur-sm">
            <Star className="size-3 fill-brand text-brand" strokeWidth={1.5} />
            <span className="tabular-nums">{fa(tour.ratingAvg.toFixed(1)).replace(".", "٫")}</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {/* وضعیت و ظرفیت */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            {tour.isLuxury && <Badge variant="brand">لوکس</Badge>}
            {tour.isConfirmedDeparture && <Badge variant="success">اجرای قطعی</Badge>}
            <span className="text-muted-foreground">
              {tour.isAvailable && tour.availableSeats > 0
                ? `${faNumber(tour.availableSeats)} ظرفیت آزاد`
                : "تکمیل ظرفیت"}
            </span>
          </div>
          <span className="rounded-control border-line border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
            {agencyLabel}
          </span>
        </div>

        {/* عنوان و مسیر */}
        <div className="space-y-1">
          <h3 className="line-clamp-2 text-base font-bold leading-snug text-foreground">
            {tour.title}
          </h3>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 shrink-0" strokeWidth={1.5} />
            <span className="truncate">
              {tour.originCity ?? "مبدا نامشخص"} ←{" "}
              {tour.destinationCity ?? tour.destinationProvince ?? tour.destinationZone ?? "مقصد خاص"}
            </span>
          </p>
        </div>

        {/* مشخصات کلیدی */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-y border-border py-2.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 text-foreground">
            <Calendar className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
            {faNumber(tour.durationDays)} روز
          </span>
          <span aria-hidden>•</span>
          <span>{tour.accommodationType ?? "اقامتگاه منتخب"}</span>
          <span aria-hidden>•</span>
          <span>{tour.transportation ?? "حمل‌ونقل برنامه‌ریزی‌شده"}</span>
        </div>

        {/* قیمت و دکمه‌ها */}
        <div className="mt-auto space-y-3 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Price amount={effectivePrice} original={originalPrice} size="sm" />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => onInspect(tour)}
              className="h-8 shrink-0 px-3 text-xs"
            >
              جزئیات
            </Button>
          </div>

          <a
            href={goUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 w-full items-center justify-between rounded-control bg-primary px-4 text-xs font-semibold text-primary-foreground transition-opacity duration-(--motion) ease-motion hover:opacity-90 active:[transform:var(--press)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>مشاهده و رزرو در {agencyLabel}</span>
            <ArrowLeft className="size-3.5" strokeWidth={2} />
          </a>
        </div>
      </div>
    </Card>
  );
}
