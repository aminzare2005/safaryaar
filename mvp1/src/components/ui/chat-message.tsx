"use client";

import * as React from "react";
import { RotateCcw, TriangleAlert } from "lucide-react";
import { cn, fa } from "@/lib/utils";

export type ChatRole = "user" | "assistant";

export interface ChatMessageProps {
  role: ChatRole;
  name?: string;
  avatar?: React.ReactNode;
  time?: Date;
  status?: "streaming" | "error";
  onRetry?: () => void;
  className?: string;
  children: React.ReactNode;
}

const clock = (d: Date) =>
  fa(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);

export function ChatMessage({
  role,
  name,
  avatar,
  time,
  status,
  onRetry,
  className,
  children,
}: ChatMessageProps) {
  if (role === "user") {
    return (
      <div className={cn("flex flex-col items-start gap-1", className)}>
        <span className="sr-only">شما:</span>
        <div
          dir="auto"
          className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-ss-md bg-secondary px-4 py-2.5 text-sm leading-7 break-words"
        >
          {children}
        </div>
        {time && (
          <time dateTime={time.toISOString()} className="px-1 text-[11px] text-muted-foreground">
            {clock(time)}
          </time>
        )}
      </div>
    );
  }
  return (
    <div
      className={cn("group/message w-full", className)}
      aria-busy={status === "streaming" || undefined}
    >
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        {avatar && (
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-card [&_svg]:size-3.5">
            {avatar}
          </div>
        )}
        <span className="font-medium text-foreground">{name ?? "دستیار"}</span>
        {time && <time dateTime={time.toISOString()}>{clock(time)}</time>}
      </div>
      <div className="min-w-0 text-sm leading-8">{children}</div>
      {status === "error" && (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          <TriangleAlert className="size-4 shrink-0" />
          <span className="flex-1">پاسخ کامل نشد. دوباره امتحان کنید.</span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex cursor-pointer items-center gap-1.5 font-medium underline underline-offset-4"
            >
              <RotateCcw className="size-3.5" />
              تلاش دوباره
            </button>
          )}
        </div>
      )}
    </div>
  );
}
