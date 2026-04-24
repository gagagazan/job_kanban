"use client";

import { AlertCircle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/utils";

type ToastBannerProps = {
  kind: "success" | "error" | "info";
  message: string;
};

const toastStyles = {
  success: {
    icon: CheckCircle2,
    className:
      "border-[rgba(18,98,72,0.18)] bg-[rgba(18,98,72,0.1)] text-[var(--ink)]",
  },
  error: {
    icon: AlertCircle,
    className:
      "border-[rgba(144,60,88,0.2)] bg-[rgba(144,60,88,0.1)] text-[var(--ink)]",
  },
  info: {
    icon: Info,
    className:
      "border-[rgba(13,83,115,0.18)] bg-[rgba(13,83,115,0.1)] text-[var(--ink)]",
  },
};

export function ToastBanner({ kind, message }: ToastBannerProps) {
  const { icon: Icon, className } = toastStyles[kind];

  return (
    <div
      className={cn(
        "pointer-events-none fixed right-4 bottom-24 z-[80] flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-editorial backdrop-blur",
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <p className="text-sm leading-6">{message}</p>
    </div>
  );
}
