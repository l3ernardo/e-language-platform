"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LogoutButton } from "@/app/dashboard/logout-button";
import { BrandLogo } from "@/components/brand/brand-logo";

const items = [
  { label: "Overview", href: "/parent", icon: "M3 10l9-7 9 7v11H3z" },
  { label: "Progress", href: "/parent/progress", icon: "M3 5h18v15H3z M12 5v15" },
  { label: "Attendance", href: "/parent/attendance", icon: "M3 5h18v16H3z M3 10h18" },
  { label: "Feedback & Reports", href: "/parent/feedback", icon: "M3 4h18v13H9l-6 4z" },
  { label: "Learning at Home", href: "/parent/learning-at-home", icon: "M3 5h18v15H3z M12 5v15" },
  { label: "Family Meetings", href: "/parent/meetings", icon: "M3 5h18v16H3z M3 10h18" },
  { label: "Family Updates", href: "/parent/updates", icon: "M3 4h18v13H9l-6 4z" },
] as const;

export function ParentWorkspaceShell({ displayName, children }: { displayName: string; children: ReactNode }) {
  const pathname = usePathname();
  const student = useSearchParams().get("student");
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "F";

  return (
    <div className="min-h-screen bg-white font-sans text-[#262438] dark:bg-neutral-950 dark:text-neutral-100 md:grid md:grid-cols-[176px_minmax(0,1fr)] lg:grid-cols-[224px_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col border-b border-[#eeedf1] bg-[#f7f7f9] px-3 py-4 dark:border-neutral-800 dark:bg-neutral-900 md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:border-r md:border-b-0">
        <div className="border-b border-[#e9e7ed] px-2 pb-4 dark:border-neutral-800">
          <div className="w-[76px] dark:hidden"><BrandLogo width={160} /></div>
          <div className="hidden w-[76px] dark:block"><BrandLogo background="dark" width={160} /></div>
          <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-[#545266] dark:text-neutral-300">Learning</p>
        </div>
        <div className="px-2 pt-5 pb-3">
          <p className="text-base font-bold">Family Portal</p>
          <p className="mt-1 text-xs text-[#646173] dark:text-neutral-400">Follow &amp; Support</p>
        </div>
        <nav aria-label="Family Portal sections" className="flex gap-1 overflow-x-auto pb-2 md:flex-col md:overflow-visible">
          {items.map(item => {
            const active = pathname === item.href;
            const href = student ? item.href + "?student=" + encodeURIComponent(student) : item.href;
            return (
              <Link key={item.href} href={href} aria-current={active ? "page" : undefined}
                className={"flex min-h-11 shrink-0 items-center gap-2 rounded-md px-2 py-2.5 text-xs lg:gap-3 lg:px-3 lg:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet " + (active ? "bg-[#eae5f5] font-bold text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]" : "text-[#5c596a] hover:bg-[#efedf4] dark:text-neutral-300 dark:hover:bg-neutral-800")}>
                <svg aria-hidden="true" focusable="false" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <details className="mt-3 border-t border-[#e9e7ed] px-2 pt-3 dark:border-neutral-800 md:mt-auto">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-brand-violet">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eae5f5] text-xs font-bold text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]">{initials}</span>
            <span className="min-w-0 flex-1 break-words text-xs font-bold">{displayName}</span>
            <span aria-hidden="true" className="text-sm text-brand-muted">⌄</span>
          </summary>
          <div className="mt-3"><LogoutButton /></div>
        </details>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
        {children}
      </main>
    </div>
  );
}
