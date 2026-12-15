import type { ComponentPropsWithRef } from "react";

export const fieldClass = "w-full min-w-0 rounded-lg border border-neutral-300 bg-workspace-surface px-3 py-2.5 text-sm text-brand-charcoal placeholder:text-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent transition-colors duration-[180ms] motion-reduce:transition-none aria-invalid:border-red-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

export function Input({ className = "", ...props }: ComponentPropsWithRef<"input">) {
  return <input {...props} className={fieldClass + " " + className} />;
}

export function Select({ className = "", ...props }: ComponentPropsWithRef<"select">) {
  return <select {...props} className={fieldClass + " " + className} />;
}

export function Textarea({ className = "", ...props }: ComponentPropsWithRef<"textarea">) {
  return <textarea {...props} className={fieldClass + " resize-y " + className} />;
}

export const badgeTones = {
  success: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",
  warning: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300",
  neutral: "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  danger: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
  info: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
} as const;

export function StatusBadge({ tone = "neutral", className = "", ...props }: ComponentPropsWithRef<"span"> & { tone?: keyof typeof badgeTones }) {
  return <span {...props} className={"inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium " + badgeTones[tone] + " " + className} />;
}

export const tableStyles = {
  container: "overflow-x-auto rounded-xl border border-workspace-border bg-workspace-surface dark:border-neutral-800 dark:bg-neutral-900",
  table: "w-full text-left text-sm",
  head: "border-b border-workspace-border bg-workspace dark:border-neutral-800 dark:bg-neutral-950",
  body: "divide-y divide-workspace-border dark:divide-neutral-800",
  row: "hover:bg-workspace dark:hover:bg-neutral-800",
  heading: "whitespace-nowrap px-4 py-4 font-medium",
  cell: "px-4 py-4 align-top",
} as const;

export const dialogSurfaceClass = "rounded-xl border border-workspace-border bg-workspace-surface p-6 text-brand-charcoal shadow-xl backdrop:bg-black/50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

export const emptyStateClass = "space-y-3 rounded-xl border border-dashed border-neutral-300 bg-workspace-surface p-8 text-center dark:border-neutral-700 dark:bg-neutral-900";

export function PaginationButton({ className = "", ...props }: ComponentPropsWithRef<"button">) {
  return <button type="button" {...props} className={"inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-workspace-border px-3 text-sm font-medium enabled:hover:bg-brand-accent-soft transition-colors duration-[180ms] motion-reduce:transition-none focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:border-brand-accent aria-[current=page]:bg-brand-accent aria-[current=page]:text-brand-charcoal disabled:opacity-50 dark:border-neutral-700 dark:enabled:hover:bg-neutral-800 " + className} />;
}
