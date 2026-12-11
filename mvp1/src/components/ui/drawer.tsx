"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DrawerProps {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  dismissible?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * دراور واکنش‌گرا: در موبایل از پایین و در دسکتاپ در مرکز صفحه باز می‌شود.
 * وقتی dismissible=false باشد، با کلیک بیرون یا Escape بسته نمی‌شود.
 */
export function Drawer({
  open,
  onOpenChange,
  dismissible = true,
  children,
  className,
}: DrawerProps) {
  const titleId = React.useId();

  React.useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (dismissible && e.key === "Escape") {
        onOpenChange?.(false);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, dismissible, onOpenChange]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={() => {
        if (dismissible) onOpenChange?.(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl border-line border-border bg-card p-5 text-card-foreground shadow-overlay animate-fade-up sm:max-w-lg sm:rounded-surface sm:p-6",
          className,
        )}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border sm:hidden" aria-hidden />
        {dismissible && (
          <button
            type="button"
            aria-label="بستن"
            onClick={() => onOpenChange?.(false)}
            className="absolute end-4 top-4 flex size-9 cursor-pointer items-center justify-center rounded-control text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
