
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
    label: "Building Blocks",
    exact: false,
  },
  {
    href: "/teacher/content/packs",
    label: "Learning Sequences",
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
  if (item.exact === true) {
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
      className="flex flex-wrap items-center gap-x-2 border-b border-brand-border dark:border-neutral-800"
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
              "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet",
              active
                ? "border-brand-violet text-brand-violet"
                : "border-transparent text-brand-muted hover:text-brand-deep-navy dark:text-neutral-400 dark:hover:text-neutral-100",
            ].join(" ")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
