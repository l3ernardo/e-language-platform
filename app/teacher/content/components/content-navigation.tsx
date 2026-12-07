
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigationItems = [
  {
    href: "/teacher/content",
    label: "Learning Capsules",
  },
  {
    href: "/teacher/content/packs",
    label: "Content Packs",
  },
  {
    href: "/teacher/content/assets",
    label: "Assets",
  },
] as const;

export function ContentNavigation() {
  const pathname = usePathname();

  const activeHref =
    navigationItems
      .slice(1)
      .find(
        (item) =>
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`),
      )?.href ?? "/teacher/content";

  return (
    <nav
      aria-label="Content Library navigation"
      className="flex flex-wrap items-center gap-x-2 border-b border-neutral-200 dark:border-neutral-800"
    >
      {navigationItems.map((item) => {
        const active = activeHref === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={
              active ? "location" : undefined
            }
            className={[
              "inline-flex min-h-11 items-center border-b-2 px-3 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
              active
                ? "border-neutral-900 text-neutral-950 dark:border-neutral-100 dark:text-neutral-100"
                : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100",
            ].join(" ")}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
