"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { WordRotate } from "@/components/animations/word-rotate";
import type { FeedStyle } from "@/lib/tour-search";

export interface OnboardingSelection {
  origin?: string;
  dest?: string;
  maxPrice?: number;
  style?: FeedStyle;
}

interface OnboardingDrawerProps {
  open: boolean;
  origins: string[];
  onComplete: (selection: OnboardingSelection, showAll?: boolean) => Promise<void>;
}

const DEST_OPTIONS = [
  { label: "جنوب و جزایر", value: "جنوب" },
  { label: "کیش", value: "کیش" },
  { label: "قشم", value: "قشم" },
  { label: "شمال و طبیعت", value: "شمال" },
  { label: "کویر", value: "کویر" },
  { label: "مشهد", value: "مشهد" },
  { label: "استانبول", value: "استانبول" },
  { label: "شیراز", value: "شیراز" },
];

const BUDGET_OPTIONS: Array<{ label: string; value?: number }> = [
  { label: "تا ۱۰ میلیون", value: 10_000_000 },
  { label: "تا ۲۰ میلیون", value: 20_000_000 },
  { label: "تا ۳۵ میلیون", value: 35_000_000 },
  { label: "بدون محدودیت", value: undefined },
];

const STYLE_OPTIONS: Array<{ label: string; value: FeedStyle }> = [
  { label: "لوکس", value: "luxury" },
  { label: "بوم‌گردی", value: "eco" },
  { label: "پرواز هوایی", value: "flight" },
  { label: "اتوبوس VIP", value: "vip" },
];

export function OnboardingDrawer({
  open,
  origins,
  onComplete,
}: OnboardingDrawerProps) {
  const [step, setStep] = React.useState<1 | 2 | 3>(1);
  const [collecting, setCollecting] = React.useState(false);
  const [selection, setSelection] = React.useState<OnboardingSelection>({});

  const originList = React.useMemo(() => {
    const preferred = ["تهران", "شیراز", "اصفهان", "مشهد", "کرج", "رشت"];
    const merged = [...preferred];
    for (const o of origins) {
      if (!merged.includes(o) && merged.length < 8) merged.push(o);
    }
    return merged;
  }, [origins]);

  async function finish(nextSelection: OnboardingSelection, showAll = false) {
    setCollecting(true);
    try {
      await onComplete(nextSelection, showAll);
    } finally {
      setCollecting(false);
    }
  }

  return (
    <Drawer open={open} dismissible={false}>
      {collecting ? (
        <div className="flex min-h-56 flex-col items-center justify-center gap-4 py-8 text-center">
          <div className="flex items-center gap-1.5 text-base font-medium text-foreground sm:text-lg">
            <span>در حال جمع‌آوری دیتا از</span>
            <WordRotate
              words={["جاباما", "اسنپ‌تریپ", "دالاهو", "امروز کجا بریم"]}
              interval={850}
              className="font-bold text-brand"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            در حال تطبیق قیمت و ظرفیت تورهای فعال…
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Progress indicator */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-(--motion) ease-motion ${
                    s === step
                      ? "w-7 bg-brand"
                      : s < step
                        ? "w-4 bg-foreground"
                        : "w-4 bg-border"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => finish({}, true)}
              className="cursor-pointer text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              نمایش همه تورها
            </button>
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">از کدوم شهر حرکت می‌کنی؟</h2>
                <p className="text-xs text-muted-foreground">
                  مبدا سفر رو انتخاب کن یا این مرحله رو رد کن
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {originList.map((city) => {
                  const active = selection.origin === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setSelection((prev) => ({ ...prev, origin: city }));
                        setStep(2);
                      }}
                      className={`flex h-11 cursor-pointer items-center justify-between rounded-control border-line px-3.5 text-sm font-medium transition-colors duration-(--motion) ease-motion ${
                        active
                          ? "border-foreground bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-foreground/35 hover:bg-muted"
                      }`}
                    >
                      <span>{city}</span>
                      {active && <Check className="size-3.5" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <span />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelection((prev) => ({ ...prev, origin: undefined }));
                    setStep(2);
                  }}
                >
                  رد کردن
                  <ArrowLeft className="size-3.5" />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">کجا دلت می‌خواد بری؟</h2>
                <p className="text-xs text-muted-foreground">
                  مقصد یا منطقه سفر رو انتخاب کن
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {DEST_OPTIONS.map((item) => {
                  const active = selection.dest === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => {
                        setSelection((prev) => ({ ...prev, dest: item.value }));
                        setStep(3);
                      }}
                      className={`flex h-11 cursor-pointer items-center justify-between rounded-control border-line px-3.5 text-sm font-medium transition-colors duration-(--motion) ease-motion ${
                        active
                          ? "border-foreground bg-primary text-primary-foreground"
                          : "border-border bg-background hover:border-foreground/35 hover:bg-muted"
                      }`}
                    >
                      <span>{item.label}</span>
                      {active && <Check className="size-3.5" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
                  <ArrowRight className="size-3.5" />
                  بازگشت
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelection((prev) => ({ ...prev, dest: undefined }));
                    setStep(3);
                  }}
                >
                  رد کردن
                  <ArrowLeft className="size-3.5" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">بودجه و سبک سفرت؟</h2>
                <p className="text-xs text-muted-foreground">
                  اختیاریه؛ می‌تونی مستقیم بری سراغ لیست تورها
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">سقف بودجه هر نفر</p>
                <div className="grid grid-cols-2 gap-2">
                  {BUDGET_OPTIONS.map((opt) => {
                    const active = selection.maxPrice === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          setSelection((prev) => ({ ...prev, maxPrice: opt.value }))
                        }
                        className={`h-10 cursor-pointer rounded-control border-line px-3 text-xs font-medium transition-colors ${
                          active
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-border bg-background hover:border-foreground/35 hover:bg-muted"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted-foreground">سبک سفر</p>
                <div className="flex flex-wrap gap-2">
                  {STYLE_OPTIONS.map((opt) => {
                    const active = selection.style === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setSelection((prev) => ({
                            ...prev,
                            style: prev.style === opt.value ? undefined : opt.value,
                          }))
                        }
                        className={`h-9 cursor-pointer rounded-control border-line px-3 text-xs font-medium transition-colors ${
                          active
                            ? "border-brand bg-brand text-brand-foreground"
                            : "border-border bg-background hover:border-foreground/35 hover:bg-muted"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
                <Button variant="ghost" size="sm" onClick={() => setStep(2)}>
                  <ArrowRight className="size-3.5" />
                  بازگشت
                </Button>
                <Button variant="default" size="md" onClick={() => finish(selection)}>
                  مشاهده تورها
                  <ArrowLeft className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
