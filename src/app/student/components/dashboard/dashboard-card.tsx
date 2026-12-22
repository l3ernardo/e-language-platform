import type { ReactNode } from "react";
import Link from "next/link";

export const dashboardLinkClass = "inline-flex min-h-10 items-center gap-2 self-start rounded-md text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-violet";

export function DashboardLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={dashboardLinkClass}>{children}<span aria-hidden="true">→</span></Link>;
}

export function DashboardCard({ title, children, className = "", featured = false }: { title: string; children: ReactNode; className?: string; featured?: boolean }) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 rounded-xl border p-5 sm:p-6 ${featured ? "border-brand-deep-navy bg-brand-deep-navy text-white dark:border-brand-deep-navy dark:bg-brand-deep-navy" : "border-brand-border bg-white text-brand-text dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"} ${className}`}>
      <h3 className={`text-sm font-semibold ${featured ? "text-white" : "text-brand-deep-navy dark:text-neutral-100"}`}>{title}</h3>
      {children}
    </section>
  );
}
