import type { ComponentPropsWithRef, ReactNode } from "react";
import Link from "next/link";

const buttonBase = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors duration-[180ms] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent disabled:cursor-not-allowed disabled:border-workspace-border disabled:bg-neutral-200 disabled:text-neutral-600 dark:disabled:border-neutral-700 dark:disabled:bg-neutral-800 dark:disabled:text-neutral-400";

export const buttonStyles = {
  primary: buttonBase + " border-brand-accent bg-brand-accent text-brand-charcoal enabled:hover:bg-brand-charcoal enabled:hover:text-white [&:any-link]:hover:bg-brand-charcoal [&:any-link]:hover:text-white",
  secondary: buttonBase + " border-brand-charcoal bg-brand-charcoal text-white enabled:hover:border-brand-accent enabled:hover:bg-brand-accent enabled:hover:text-brand-charcoal [&:any-link]:hover:border-brand-accent [&:any-link]:hover:bg-brand-accent [&:any-link]:hover:text-brand-charcoal dark:border-neutral-500",
  outline: buttonBase + " border-brand text-brand-ink enabled:hover:border-brand-accent enabled:hover:bg-brand-accent-soft [&:any-link]:hover:border-brand-accent [&:any-link]:hover:bg-brand-accent-soft dark:text-neutral-100 dark:enabled:hover:text-brand-charcoal dark:[&:any-link]:hover:text-brand-charcoal",
  danger: buttonBase + " border-red-300 text-red-700 enabled:hover:border-red-700 enabled:hover:bg-red-700 enabled:hover:text-white dark:border-red-800 dark:text-red-400",
} as const;

export const textLinkClass = "transition-colors duration-[180ms] motion-reduce:transition-none hover:text-brand-accent-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:hover:text-brand-accent dark:focus-visible:outline-brand-accent";

export const arrowMotionClass = "motion-safe:transition-transform motion-safe:duration-[180ms] motion-safe:group-hover:translate-x-1";

export function Button({ variant = "primary", className = "", type = "button", ...props }: ComponentPropsWithRef<"button"> & { variant?: keyof typeof buttonStyles }) {
  return <button {...props} type={type} className={buttonStyles[variant] + " " + className} />;
}

const cardBase = "rounded-xl border border-workspace-border bg-workspace-surface p-5 dark:border-neutral-800 dark:bg-neutral-900";
const cardInteractive = "group transition-[border-color,translate] duration-[180ms] motion-reduce:transition-none hover:border-brand-accent motion-safe:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:hover:border-brand-accent dark:focus-visible:outline-brand-accent";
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
