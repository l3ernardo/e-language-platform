
"use client";

import { useEffect, useRef } from "react";

import {
  usePathname,
  useRouter,
} from "next/navigation";

import {
  getCatalogDetailKind,
  rememberCatalogRoute,
  resolveCatalogReturnRoute,
  type CatalogRoute,
} from "@/lib/content/catalog-navigation";

export function CatalogReturnNavigation() {
  const pathname = usePathname();
  const router = useRouter();

  const previousCatalog =
    useRef<CatalogRoute | null>(null);

  useEffect(() => {
    previousCatalog.current =
      rememberCatalogRoute(
        pathname,
        previousCatalog.current,
      );
  }, [pathname]);

  const detailKind =
    getCatalogDetailKind(pathname);

  if (!detailKind) {
    return null;
  }

  function handleReturn() {
    const destination =
      resolveCatalogReturnRoute(
        pathname,
        previousCatalog.current,
      );

    router.push(destination);
  }

  return (
    <nav aria-label="Return to catalog">
      <button
        type="button"
        onClick={handleReturn}
        className="inline-flex min-h-10 items-center gap-2 rounded-md px-1 text-sm font-medium text-neutral-600 hover:text-neutral-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-neutral-400 dark:hover:text-neutral-100"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <path d="m12 19-7-7 7-7" />
          <path d="M5 12h14" />
        </svg>

        Back to catalog
      </button>
    </nav>
  );
}
