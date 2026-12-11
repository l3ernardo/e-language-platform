
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  {
    href: "/teacher/content",
    label: "Discover",
    exact: true,
  },
  {
    href: "/teacher/content/capsules",
    label: "Learning Capsules",
    exact: false,
  },
  {
    href: "/teacher/content/packs",
    label: "Content Packs",
    exact: false,
  },
  {
    href: "/teacher/content/assets",
    label: "My Stuff",
    exact: false,
  },
] as const;

type NavigationItem =
  (typeof navigationItems)[number];

function isNavigationItemActive(
  pathname: string,
  item: NavigationItem,
): boolean {
  if (item.exact) {
    return pathname === item.href;
  }

  return (
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`)
  );
}

export function ContentNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Content Library navigation"
      className="flex flex-wrap items-center gap-x-2 rounded-t-xl border-b border-workspace-border bg-workspace-surface px-2 dark:bg-neutral-900 dark:border-neutral-800"
    >
      {navigationItems.map((item) => {
        const active = isNavigationItemActive(
          pathname,
          item,
        );

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              active ? "location" : undefined
            }
            className={[
              "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors duration-[180ms] motion-reduce:transition-none",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent",
              active
                ? "border-brand-accent text-brand-charcoal dark:border-brand-accent dark:text-neutral-100"
                : "border-transparent text-neutral-600 hover:bg-brand-accent-soft hover:text-brand-charcoal dark:text-neutral-400 dark:hover:bg-brand-accent-soft dark:hover:text-brand-charcoal",
            ].join(" ")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
