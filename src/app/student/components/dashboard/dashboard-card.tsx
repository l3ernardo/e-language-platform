import type { ReactNode } from "react";
import Link from "next/link";

export const dashboardLinkClass = "inline-flex min-h-10 items-center gap-2 self-start rounded-md text-sm font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4";

export function DashboardLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={dashboardLinkClass}>{children}<span aria-hidden="true">→</span></Link>;
}

export function DashboardCard({ title, children, className = "", featured = false }: { title: string; children: ReactNode; className?: string; featured?: boolean }) {
  return (
    <section className={`flex min-w-0 flex-col gap-4 rounded-xl border p-5 sm:p-6 ${featured ? "border-neutral-300 bg-neutral-200 text-neutral-950 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100" : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900"} ${className}`}>
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}
