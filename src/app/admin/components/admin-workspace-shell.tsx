
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { LogoutButton } from "@/app/dashboard/logout-button";

const navigation = [
  { label: "Overview", href: "/admin" },
  { label: "Users & Access", href: "/admin/users" },
];

export function AdminWorkspaceShell({
  children,
  displayName,
}: {
  children: ReactNode;
  displayName: string;
}) {
  const pathname = usePathname();

  const pageTitle =
    pathname === "/admin/users/create"
      ? "Create Teacher"
      : pathname.startsWith("/admin/users")
        ? "Users & Access"
        : "Overview";

  return (
    <div className="min-h-screen bg-brand-surface font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100">

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-brand-border bg-white px-4 py-6 dark:border-neutral-800 dark:bg-neutral-950 lg:block">

        <div className="px-3">
          <p className="text-base font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            2Connect
          </p>
          <p className="mt-4 border-t border-brand-border pt-4 text-sm font-semibold dark:border-neutral-800">
            System Admin
          </p>
        </div>

        <nav
          aria-label="Admin navigation"
          className="mt-6 space-y-2"
        >
          {navigation.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-md px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet ${
                  active
                    ? "bg-brand-deep-navy text-white dark:bg-neutral-700 dark:text-neutral-100"
                    : "text-brand-text hover:bg-brand-surface dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main workspace */}
      <div className="min-h-screen lg:pl-60">

        <header className="sticky top-0 z-30 border-b border-brand-border bg-white dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-baseline gap-3">
              <span className="shrink-0 text-sm font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100 lg:hidden">
                2Connect
              </span>
              <h1 className="text-xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
                {pageTitle}
              </h1>
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <span className="max-w-56 break-words text-sm text-brand-muted dark:text-neutral-300">
                {displayName}
              </span>

              <LogoutButton />
            </div>
          </div>

          {/* Mobile navigation */}
          <nav
            aria-label="Mobile admin navigation"
            className="flex flex-wrap gap-2 px-4 pb-3 lg:hidden"
          >
            {navigation.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href ||
                    pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet ${
                    active
                      ? "bg-brand-deep-navy font-semibold text-white dark:bg-neutral-700 dark:text-neutral-100"
                      : "text-brand-text hover:bg-brand-surface dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-[1152px] px-5 py-8 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
