import type { ComponentPropsWithRef, ReactNode } from "react";
import Link from "next/link";

export const buttonStyles = {
  primary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-accent px-4 py-2.5 text-sm font-semibold text-brand-charcoal hover:bg-brand-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  secondary: "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-charcoal px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-ink focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  outline: "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-brand px-4 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:text-neutral-100 dark:hover:bg-neutral-800",
} as const;

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentPropsWithRef<"button"> & { variant?: keyof typeof buttonStyles }) {
  return <button {...props} type={type} className={buttonStyles[variant] + " " + className} />;
}

const cardBase = "rounded-xl border border-workspace-border bg-workspace-surface p-5 dark:border-neutral-800 dark:bg-neutral-900";
const cardInteractive = "group transition-colors hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 dark:hover:border-neutral-600";
const cardAccent = "border-b-4 border-b-brand-accent dark:border-b-brand-accent";

export function Card({ className = "", accent = false, ...props }: ComponentPropsWithRef<"div"> & { accent?: boolean }) {
  return <div {...props} className={[cardBase, accent ? cardAccent : "", className].join(" ")} />;
}

export function CardLink({ className = "", accent = false, ...props }: ComponentPropsWithRef<typeof Link> & { accent?: boolean }) {
  return <Link {...props} className={[cardBase, cardInteractive, accent ? cardAccent + " hover:border-b-brand-accent dark:hover:border-b-brand-accent" : "", className].join(" ")} />;
}

const iconStyles = {
  charcoal: "bg-brand-charcoal text-white dark:bg-neutral-700 dark:text-white",
  amber: "bg-brand-accent text-brand-on-accent",
  soft: "bg-brand-accent-soft text-brand-charcoal dark:bg-brand-accent dark:text-brand-charcoal",
} as const;

export function IconCircle({ tone = "charcoal", children }: { tone?: keyof typeof iconStyles; children: ReactNode }) {
  return <div className={"shrink-0 rounded-full p-3 " + iconStyles[tone]}>{children}</div>;
}
