"use client";

import * as React from "react";
import { ArrowLeft, Square } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PromptInputProps {
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  onStop?: () => void;
  loading?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * جعبه‌ی پرامپت مینیمال تک‌سطری با رشد خودکار تا ۱۲۰px.
 */
export function PromptInput({
  value,
  onChange,
  onSubmit,
  onStop,
  loading,
  placeholder = "تور دلخواهتان را بنویسید…",
  className,
}: PromptInputProps) {
  const [internal, setInternal] = React.useState("");
  const v = value ?? internal;
  const ref = React.useRef<HTMLTextAreaElement>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [v]);

  function submit() {
    if (!v.trim() || loading) return;
    onSubmit?.(v.trim());
    if (value === undefined) setInternal("");
  }

  return (
    <div
      className={cn(
        "flex items-end gap-2 rounded-surface border-line border-input bg-card px-3 py-1.5 transition-colors duration-(--motion) ease-motion focus-within:border-foreground",
        className,
      )}
    >
      <textarea
        ref={ref}
        rows={1}
        value={v}
        placeholder={placeholder}
        onChange={(e) => {
          if (value === undefined) setInternal(e.target.value);
          onChange?.(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            submit();
          }
        }}
        className="block max-h-[120px] min-h-9 flex-1 resize-none bg-transparent py-1.5 text-sm leading-6 outline-none placeholder:text-muted-foreground/75"
      />
      {loading ? (
        <button
          type="button"
          aria-label="توقف جستجو"
          onClick={onStop}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-control border-line border-border bg-secondary text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Square className="size-3.5 fill-current" />
        </button>
      ) : (
        <button
          type="button"
          aria-label="جستجو"
          disabled={!v.trim()}
          onClick={submit}
          className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-control bg-primary text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowLeft className="size-4" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}
