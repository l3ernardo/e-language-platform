import type { ReactNode } from "react";
import Link from "next/link";

const focusClass = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";
export const dashboardLinkClass = "inline-flex min-h-10 items-center gap-1 self-start rounded-md text-xs font-bold text-[#5141a5] underline-offset-4 hover:underline dark:text-violet-300 " + focusClass;

export function DashboardLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className={dashboardLinkClass}>{children}<span aria-hidden="true">›</span></Link>;
}

export function DashboardAction({ href, children, light = false }: { href: string; children: ReactNode; light?: boolean }) {
  return (
    <Link href={href} className={`flex min-h-10 w-full items-center justify-center gap-1 rounded-lg px-4 py-2 text-center text-xs font-bold ${light ? "bg-white text-brand-deep-navy hover:bg-[#f5f4fa]" : "bg-brand-deep-navy text-white hover:brightness-125 dark:bg-violet-700"} ${light ? "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" : focusClass}`}>
      {children}
    </Link>
  );
}

export function DashboardCard({ title, icon, action, children, className = "", featured = false }: { title: string; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; featured?: boolean }) {
  return (
    <section className={`flex min-w-0 flex-col gap-3 rounded-xl border p-4 sm:p-[18px] ${featured ? "border-[#6650df] bg-[#6650df] text-white" : "border-brand-border bg-white text-brand-deep-navy dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100"} ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={`flex min-w-0 items-center gap-2 text-sm font-bold ${featured ? "text-white" : "text-brand-deep-navy dark:text-neutral-100"}`}>{icon}{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
