
"use client";

import Link from "next/link";

import { usePathname } from "next/navigation";

export function ContentNavigation() {
  const pathname = usePathname();

  const isPacksActive =
    pathname === "/teacher/content/packs" ||
    pathname.startsWith(
      "/teacher/content/packs/",
    );

  const isAssetsActive =
    pathname === "/teacher/content/assets" ||
    pathname.startsWith(
      "/teacher/content/assets/",
    );

  const isCapsulesActive =
    !isPacksActive && !isAssetsActive;

  function linkClassName(
    active: boolean,
  ): string {
    return [
      "inline-flex min-h-11 shrink-0 items-center border-b-2 px-3 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",

      active
        ? "border-neutral-900 text-neutral-950 dark:border-neutral-100 dark:text-neutral-100"
        : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100",
    ].join(" ");
  }

  return (
    <nav
      aria-label="Content Library navigation"
      className="flex flex-wrap items-center gap-x-2 border-b border-neutral-200 dark:border-neutral-800"
    >
      <Link
        href="/teacher/content"
        aria-current={
          isCapsulesActive
            ? "page"
            : undefined
        }
        className={
          linkClassName(
            isCapsulesActive,
          )
        }
      >
        Learning Capsules
      </Link>

      <Link
        href="/teacher/content/packs"
        aria-current={
          isPacksActive
            ? "page"
            : undefined
        }
        className={
          linkClassName(
            isPacksActive,
          )
        }
      >
        Content Packs
      </Link>

      <span
        aria-disabled="true"
        className="inline-flex min-h-11 items-center gap-2 px-3 py-3 text-sm text-neutral-500 dark:text-neutral-500"
      >
        Assets

        <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs dark:bg-neutral-800">
          Soon
        </span>
      </span>
    </nav>
  );
}
