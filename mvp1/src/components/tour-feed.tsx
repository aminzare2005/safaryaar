"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { TourCard } from "@/components/tour-card";
import { TourDetailDialog } from "@/components/tour-detail-dialog";
import {
  OnboardingDrawer,
  type OnboardingSelection,
} from "@/components/onboarding-drawer";
import type {
  FeedAgency,
  FeedFacets,
  FeedSort,
  FeedStyle,
  TourCardDTO,
} from "@/lib/tour-search";
import { faNumber } from "@/lib/utils";

interface TourFeedProps {
  initialTours: TourCardDTO[];
  initialTotal: number;
  initialHasMore: boolean;
  facets: FeedFacets;
  showOnboardingInitially: boolean;
}

const BUDGET_STEPS = [
  { label: "همه قیمت‌ها", value: "" },
  { label: "تا ۱۰ میلیون", value: "10000000" },
  { label: "تا ۲۰ میلیون", value: "20000000" },
  { label: "تا ۳۵ میلیون", value: "35000000" },
  { label: "تا ۶۰ میلیون", value: "60000000" },
];

const DEST_QUICK = [
  { label: "همه مقصدها", value: "" },
  { label: "جنوب", value: "جنوب" },
  { label: "کیش", value: "کیش" },
  { label: "قشم", value: "قشم" },
  { label: "شمال", value: "شمال" },
  { label: "کویر", value: "کویر" },
  { label: "مشهد", value: "مشهد" },
  { label: "شیراز", value: "شیراز" },
  { label: "استانبول", value: "استانبول" },
];

const STYLE_PILLS: Array<{ label: string; value: FeedStyle | "" }> = [
  { label: "همه سبک‌ها", value: "" },
  { label: "لوکس", value: "luxury" },
  { label: "بوم‌گردی", value: "eco" },
  { label: "هوایی", value: "flight" },
  { label: "اتوبوس VIP", value: "vip" },
];

export function TourFeed({
  initialTours,
  initialTotal,
  initialHasMore,
  facets,
  showOnboardingInitially,
}: TourFeedProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [sessionId] = React.useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `sess_${Date.now()}`,
  );

  const [drawerOpen, setDrawerOpen] = React.useState(showOnboardingInitially);
  const [tours, setTours] = React.useState<TourCardDTO[]>(initialTours);
  const [total, setTotal] = React.useState(initialTotal);
  const [hasMore, setHasMore] = React.useState(initialHasMore);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [loadingMore, setLoadingMore] = React.useState(false);
  const [inspectedTour, setInspectedTour] = React.useState<TourCardDTO | null>(null);

  const origin = searchParams.get("origin") ?? "";
  const dest = searchParams.get("dest") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const style = (searchParams.get("style") ?? "") as FeedStyle | "";
  const agency = (searchParams.get("agency") ?? "all") as FeedAgency;
  const sort = (searchParams.get("sort") ?? "relevance") as FeedSort;

  const hasActiveFilter = Boolean(
    origin || dest || maxPrice || style || (agency && agency !== "all") || sort !== "relevance",
  );

  const buildApiUrl = React.useCallback(
    (
      paramsObj: {
        origin?: string;
        dest?: string;
        maxPrice?: string;
        style?: string;
        agency?: string;
        sort?: string;
      },
      nextPage = 1,
    ) => {
      const qs = new URLSearchParams();
      if (paramsObj.origin) qs.set("origin", paramsObj.origin);
      if (paramsObj.dest) qs.set("dest", paramsObj.dest);
      if (paramsObj.maxPrice) qs.set("maxPrice", paramsObj.maxPrice);
      if (paramsObj.style) qs.set("style", paramsObj.style);
      if (paramsObj.agency && paramsObj.agency !== "all") qs.set("agency", paramsObj.agency);
      if (paramsObj.sort && paramsObj.sort !== "relevance") qs.set("sort", paramsObj.sort);
      qs.set("page", String(nextPage));
      qs.set("limit", "18");
      return `/api/tours?${qs.toString()}`;
    },
    [],
  );

  const syncUrlAndFetch = React.useCallback(
    async (next: {
      origin?: string;
      dest?: string;
      maxPrice?: string;
      style?: string;
      agency?: string;
      sort?: string;
      all?: boolean;
    }) => {
      const urlParams = new URLSearchParams();
      if (next.origin) urlParams.set("origin", next.origin);
      if (next.dest) urlParams.set("dest", next.dest);
      if (next.maxPrice) urlParams.set("maxPrice", next.maxPrice);
      if (next.style) urlParams.set("style", next.style);
      if (next.agency && next.agency !== "all") urlParams.set("agency", next.agency);
      if (next.sort && next.sort !== "relevance") urlParams.set("sort", next.sort);

      if (urlParams.toString() === "" || next.all) {
        urlParams.set("all", "1");
      }

      router.replace(`/?${urlParams.toString()}`, { scroll: false });

      setLoading(true);
      try {
        const res = await fetch(buildApiUrl(next, 1));
        const data = (await res.json()) as {
          tours: TourCardDTO[];
          total: number;
          hasMore: boolean;
        };
        setTours(data.tours);
        setTotal(data.total);
        setHasMore(data.hasMore);
        setPage(1);
      } finally {
        setLoading(false);
      }
    },
    [buildApiUrl, router],
  );

  async function handleOnboardingComplete(selection: OnboardingSelection, showAll = false) {
    const next = {
      origin: showAll ? undefined : selection.origin,
      dest: showAll ? undefined : selection.dest,
      maxPrice: showAll || !selection.maxPrice ? undefined : String(selection.maxPrice),
      style: showAll ? undefined : selection.style,
      agency: "all",
      sort: "relevance",
      all: showAll || (!selection.origin && !selection.dest && !selection.maxPrice && !selection.style),
    };

    const minDelay = new Promise((r) => setTimeout(r, 1500));
    await Promise.all([syncUrlAndFetch(next), minDelay]);
    setDrawerOpen(false);
  }

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const res = await fetch(
        buildApiUrl({ origin, dest, maxPrice, style, agency, sort }, nextPage),
      );
      const data = (await res.json()) as {
        tours: TourCardDTO[];
        total: number;
        hasMore: boolean;
      };
      setTours((prev) => [...prev, ...data.tours]);
      setTotal(data.total);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } finally {
      setLoadingMore(false);
    }
  }

  function updateFilter(patch: Partial<Record<"origin" | "dest" | "maxPrice" | "style" | "agency" | "sort", string>>) {
    void syncUrlAndFetch({
      origin,
      dest,
      maxPrice,
      style,
      agency,
      sort,
      ...patch,
    });
  }

  const queryContext = [origin && `از ${origin}`, dest && `به ${dest}`, style]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-xl font-bold text-foreground">سفریار</span>
            <span className="hidden border-s border-border ps-3 text-xs text-muted-foreground sm:inline">
              {faNumber(total)} تور فعال
            </span>
          </div>

          <Button size="sm" variant="outline" onClick={() => setDrawerOpen(true)}>
            <SlidersHorizontal className="size-3.5" strokeWidth={1.5} />
            انتخاب مجدد مسیر
          </Button>
        </div>

        {/* Horizontal Filter Bar */}
        <div className="border-t border-border bg-card/80">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
            {/* Origin */}
            <select
              aria-label="فیلتر مبدا"
              value={origin}
              onChange={(e) => updateFilter({ origin: e.target.value })}
              className="h-9 shrink-0 cursor-pointer rounded-control border-line border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground"
            >
              <option value="">همه مبداها</option>
              {facets.origins.map((o) => (
                <option key={o.name} value={o.name}>
                  از {o.name}
                </option>
              ))}
            </select>

            {/* Destination */}
            <select
              aria-label="فیلتر مقصد"
              value={dest}
              onChange={(e) => updateFilter({ dest: e.target.value })}
              className="h-9 shrink-0 cursor-pointer rounded-control border-line border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground"
            >
              {DEST_QUICK.map((d) => (
                <option key={d.label} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>

            {/* Budget */}
            <select
              aria-label="فیلتر بودجه"
              value={maxPrice}
              onChange={(e) => updateFilter({ maxPrice: e.target.value })}
              className="h-9 shrink-0 cursor-pointer rounded-control border-line border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground"
            >
              {BUDGET_STEPS.map((b) => (
                <option key={b.label} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>

            {/* Agency */}
            <select
              aria-label="فیلتر پلتفرم"
              value={agency}
              onChange={(e) => updateFilter({ agency: e.target.value })}
              className="h-9 shrink-0 cursor-pointer rounded-control border-line border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground"
            >
              <option value="all">همه پلتفرم‌ها</option>
              <option value="jabama">جاباما</option>
              <option value="snapptrip">اسنپ‌تریپ</option>
              <option value="dalahoo">دالاهو</option>
              <option value="emrooz">امروز کجا بریم</option>
            </select>

            {/* Style pills */}
            <div className="flex shrink-0 items-center gap-1.5 border-s border-border ps-2">
              {STYLE_PILLS.map((p) => {
                const active = style === p.value;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => updateFilter({ style: p.value })}
                    className={`h-9 shrink-0 cursor-pointer rounded-control border-line px-3 text-xs font-medium transition-colors ${
                      active
                        ? "border-foreground bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Sort */}
            <select
              aria-label="مرتب‌سازی"
              value={sort}
              onChange={(e) => updateFilter({ sort: e.target.value })}
              className="ms-auto h-9 shrink-0 cursor-pointer rounded-control border-line border-input bg-background px-2.5 text-xs font-medium text-foreground outline-none focus:border-foreground"
            >
              <option value="relevance">پیشنهادی</option>
              <option value="price_asc">ارزان‌ترین</option>
              <option value="price_desc">گران‌ترین</option>
              <option value="rating">بالاترین امتیاز</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={() => syncUrlAndFetch({ all: true })}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-control px-2.5 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
                حذف فیلترها
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Feed Body */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground sm:hidden">
          <span>{faNumber(total)} تور فعال</span>
        </div>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} shimmer className="h-80 w-full" />
            ))}
          </div>
        ) : tours.length === 0 ? (
          <EmptyState
            title="توری با این فیلترها پیدا نشد"
            description="فیلترهای مبدا، مقصد یا سقف بودجه را تغییر دهید تا گزینه‌های فعال نمایش داده شوند."
            action={
              <Button variant="default" size="sm" onClick={() => syncUrlAndFetch({ all: true })}>
                نمایش همه تورها
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {tours.map((tour) => (
                <TourCard
                  key={`${tour.sourceAgency}-${tour.id}`}
                  tour={tour}
                  queryContext={queryContext || "feed"}
                  sessionId={sessionId}
                  onInspect={setInspectedTour}
                />
              ))}
            </div>

            {hasMore && (
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  size="md"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                >
                  {loadingMore ? "در حال بارگذاری…" : "نمایش بیشتر"}
                </Button>
              </div>
            )}
          </>
        )}
      </main>

      {drawerOpen && (
        <OnboardingDrawer
          open={drawerOpen}
          origins={facets.origins.map((o) => o.name)}
          onComplete={handleOnboardingComplete}
        />
      )}

      <TourDetailDialog
        tour={inspectedTour}
        open={inspectedTour !== null}
        onOpenChange={(open) => {
          if (!open) setInspectedTour(null);
        }}
        queryContext={queryContext || "feed"}
        sessionId={sessionId}
      />
    </div>
  );
}
