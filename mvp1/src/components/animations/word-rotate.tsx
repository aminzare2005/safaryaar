"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * چرخش کلمه (VibeFarsi): هر کلمه با تاری نرم و حرکت رو به بالا جایگزین قبلی می‌شود.
 */
export function WordRotate({
  words,
  interval = 1400,
  className,
}: {
  words: string[];
  interval?: number;
  className?: string;
}) {
  const [i, setI] = React.useState(0);

  React.useEffect(() => {
    if (words.length <= 1) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % words.length), interval);
    return () => window.clearInterval(id);
  }, [words.length, interval]);

  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");

  return (
    <span className={cn("relative inline-block align-baseline", className)} aria-live="polite">
      <span
        aria-hidden
        data-text={longest}
        className="invisible whitespace-nowrap before:content-[attr(data-text)]"
      />
      <span className="absolute inset-0 overflow-hidden">
        <span
          key={i}
          className="block whitespace-nowrap"
          style={{ animation: "word-in 0.55s cubic-bezier(0.16,1,0.3,1) both" }}
        >
          {words[i]}
        </span>
      </span>
    </span>
  );
}
