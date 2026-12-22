"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { LogoutButton } from "@/app/dashboard/logout-button";

const links = [
  { label: "Overview", href: "/parent", icon: "M3 10l9-7 9 7v10H3z M9 20v-7h6v7" },
  { label: "Progress", href: "/parent/progress", icon: "M4 19V5 M4 19h16 M8 15l4-4 3 2 5-7" },
  { label: "Attendance", href: "/parent/attendance", icon: "M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M8 16l3 2 5-5" },
  { label: "Feedback & Reports", href: "/parent/feedback", icon: "M4 4h16v12H9l-5 4z M8 8h8 M8 12h6" },
  { label: "Learning at Home", href: "/parent/learning-at-home", icon: "M3 5h6l3 2 3-2h6v14h-6l-3 2-3-2H3z M12 7v14" },
  { label: "Family Meetings", href: "/parent/meetings", icon: "M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-3a6 6 0 0 1 12 0v3 M17 5a4 4 0 0 1 0 7 M22 21v-3a6 6 0 0 0-5-6" },
  { label: "Family Updates", href: "/parent/updates", icon: "M6 17h12l-2-4V9a4 4 0 0 0-8 0v4z M10 21h4" },
] as const;

function PortalBrand() {
  return (
    <div className="space-y-5 px-2">
      <BrandLogo width={160} className="dark:hidden" />
      <BrandLogo background="dark" width={160} className="hidden dark:block" />
      <div>
        <p className="text-base font-semibold text-brand-deep-navy dark:text-white">Family Portal</p>
        <p className="text-xs text-brand-muted dark:text-neutral-400">Follow &amp; Support</p>
      </div>
    </div>
  );
}

function PortalNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const student = useSearchParams().get("student");
  return (
    <nav aria-label="Family Portal sections" className="space-y-1">
      {links.map(({ label, href, icon }) => {
        const active = pathname === href;
        const url = student ? href + "?student=" + encodeURIComponent(student) : href;
        return (
          <Link key={href} href={url} onClick={onNavigate} aria-current={active ? "page" : undefined}
            className={"flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet " + (active ? "bg-brand-violet/10 text-brand-deep-navy dark:bg-brand-violet/25 dark:text-white" : "text-brand-muted hover:bg-brand-surface hover:text-brand-deep-navy dark:text-neutral-300 dark:hover:bg-neutral-800")}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={"size-5 shrink-0 " + (active ? "text-brand-violet dark:text-violet-300" : "")}><path d={icon} /></svg>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function GuardianAccount({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  return (
    <div className="space-y-3 border-t border-brand-border pt-4 dark:border-neutral-800">
      <div className="flex items-center gap-3 px-2">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-violet/10 text-xs font-semibold text-brand-deep-navy dark:bg-brand-violet/25 dark:text-white">{initials}</span>
        <p className="min-w-0 wrap-break-word text-sm font-medium">{name}</p>
      </div>
      <LogoutButton />
    </div>
  );
}

export function ParentWorkspaceShell({ name, children }: { name: string; children: ReactNode }) {
  const mobileMenu = useRef<HTMLDetailsElement>(null);
  return (
    <div className="min-h-screen bg-brand-surface font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100">
      <a href="#family-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3 focus:text-brand-deep-navy">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-7 overflow-y-auto border-r border-brand-border bg-white px-4 py-7 dark:border-neutral-800 dark:bg-neutral-900 lg:flex">
        <PortalBrand />
        <PortalNavigation />
        <div className="mt-auto"><GuardianAccount name={name} /></div>
      </aside>
      <header className="sticky top-0 z-20 border-b border-brand-border bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900 lg:hidden">
        <details ref={mobileMenu} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-brand-violet [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-3"><BrandLogo variant="symbol" width={36} decorative /><span className="text-sm font-semibold">Family Portal</span></span>
            <span className="flex items-center gap-2 text-sm font-medium"><span>Menu</span><svg aria-hidden="true" className="size-5 group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg></span>
          </summary>
          <div className="mt-3 max-h-[70dvh] space-y-4 overflow-y-auto">
            <PortalNavigation onNavigate={() => { if (mobileMenu.current) mobileMenu.current.open = false; }} />
            <GuardianAccount name={name} />
          </div>
        </details>
      </header>
      <main id="family-content" className="min-w-0 lg:ml-64">
        <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}
