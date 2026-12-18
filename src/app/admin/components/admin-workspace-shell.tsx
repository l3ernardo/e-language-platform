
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
    <div className="min-h-screen bg-neutral-50 font-sans text-neutral-950 dark:bg-neutral-950 dark:text-neutral-100">

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-neutral-200 bg-white px-4 py-6 dark:border-neutral-800 dark:bg-neutral-950 lg:block">

        <p className="px-3 text-sm font-semibold tracking-wide">
          System Admin
        </p>

        <nav
          aria-label="Admin navigation"
          className="mt-8 space-y-2"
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
                className={`block rounded-md px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  active
                    ? "bg-neutral-100 dark:bg-neutral-800"
                    : "hover:bg-neutral-100 dark:hover:bg-neutral-800"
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

        <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">

          <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">

            <h1 className="text-xl font-semibold tracking-tight">
              {pageTitle}
            </h1>

            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <span className="max-w-56 break-words text-sm text-neutral-700 dark:text-neutral-300">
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
                  className={`rounded-md px-3 py-2 text-sm focus-visible:outline-2 ${
                    active
                      ? "bg-neutral-100 font-semibold dark:bg-neutral-800"
                      : "hover:bg-neutral-100 dark:hover:bg-neutral-800"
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
