import { Suspense } from "react";
import { TourFeed } from "@/components/tour-feed";
import {
  getFeedFacets,
  queryTourFeed,
  type FeedAgency,
  type FeedSort,
  type FeedStyle,
} from "@/lib/tour-search";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    origin?: string;
    dest?: string;
    maxPrice?: string;
    style?: string;
    agency?: string;
    sort?: string;
    all?: string;
  }>;
}

export default async function HomePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const hasUrlParams = Boolean(
    sp.origin || sp.dest || sp.maxPrice || sp.style || sp.agency || sp.sort || sp.all,
  );

  const style: FeedStyle | undefined =
    sp.style === "luxury" || sp.style === "eco" || sp.style === "flight" || sp.style === "vip"
      ? sp.style
      : undefined;

  const agency: FeedAgency =
    sp.agency === "jabama" ||
    sp.agency === "snapptrip" ||
    sp.agency === "dalahoo" ||
    sp.agency === "emrooz"
      ? sp.agency
      : "all";

  const sort: FeedSort =
    sp.sort === "price_asc" || sp.sort === "price_desc" || sp.sort === "rating"
      ? sp.sort
      : "relevance";

  const maxPrice = sp.maxPrice ? Number(sp.maxPrice) : undefined;

  const initialFeed = queryTourFeed({
    origin: sp.origin,
    dest: sp.dest,
    maxPrice: maxPrice && Number.isFinite(maxPrice) ? maxPrice : undefined,
    style,
    agency,
    sort,
    page: 1,
    limit: 18,
  });

  const facets = getFeedFacets();

  return (
    <Suspense>
      <TourFeed
        initialTours={initialFeed.tours}
        initialTotal={initialFeed.total}
        initialHasMore={initialFeed.hasMore}
        facets={facets}
        showOnboardingInitially={!hasUrlParams}
      />
    </Suspense>
  );
}
