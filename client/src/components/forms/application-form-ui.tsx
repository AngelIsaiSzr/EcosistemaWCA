import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FormSection({
  step,
  title,
  description,
  accent = "blue",
  children,
}: {
  step: string;
  title: string;
  description?: string;
  accent?: "blue" | "red";
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
            accent === "red" ? "bg-[#FF3333]" : "bg-accent-blue",
          )}
        >
          {step}
        </span>
        <div>
          <h2 className="font-heading text-lg font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export function FormField({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-2 block font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-red-500">{error}</span>}
    </label>
  );
}

export function ChoiceCard({
  selected,
  title,
  description,
  accent = "blue",
  onSelect,
}: {
  selected: boolean;
  title: string;
  description?: string;
  accent?: "blue" | "red";
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "rounded-xl border p-4 text-left transition-colors",
        selected
          ? accent === "red"
            ? "border-[#FF3333] bg-[#FF3333]/10"
            : "border-accent-blue bg-accent-blue/10"
          : "border-black/10 bg-primary-900 hover:border-black/20 dark:border-white/10 dark:hover:border-white/20",
      )}
    >
      <p className="font-medium">{title}</p>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </button>
  );
}

export const applicationInputClass =
  "h-11 w-full rounded-xl border border-black/10 bg-primary-900 px-3 text-sm outline-none transition-colors focus:border-accent-blue dark:border-white/10";

export const applicationTextareaClass =
  "min-h-[120px] w-full rounded-xl border border-black/10 bg-primary-900 px-3 py-3 text-sm outline-none transition-colors focus:border-accent-blue dark:border-white/10";
