
import Link from "next/link";

import {
  ContentCatalog,
} from "../content-catalog";

import type {
  CapsuleCatalogItem,
  LibraryPackItem,
} from "@/lib/content/content-catalog";

type ContentDiscoverProps = {
  capsules: readonly CapsuleCatalogItem[];
  contentPacks: readonly LibraryPackItem[];
};

const browseAreas = [
  {
    href: "/teacher/content/capsules",
    title: "Building Blocks",
    description:
      "Find reusable learning materials for your teaching practice.",
    action: "Browse Building Blocks",
  },
  {
    href: "/teacher/content/packs",
    title: "Learning Sequences",
    description:
      "Explore collections of connected learning materials.",
    action: "Browse Learning Sequences",
  },
] as const;

export function ContentDiscover({
  capsules,
  contentPacks,
}: ContentDiscoverProps) {
  return (
    <div className="space-y-8">
      <section
        aria-labelledby="discover-heading"
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-violet">
            Content Library
          </p>

          <h2
            id="discover-heading"
            className="text-3xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100"
          >
            Discover
          </h2>

          <p className="max-w-2xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
            Find learning content, explore
            your library and discover materials
            for your next teaching experience.
          </p>
        </div>

        <details className="relative shrink-0">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border border-brand-border bg-white px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800 [&::-webkit-details-marker]:hidden">
            Quick add
            <span aria-hidden="true">▾</span>
          </summary>

          <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-brand-border bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
            <Link
              href="/teacher/content/capsules/new"
              className="block rounded-md px-3 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Add Building Block
            </Link>

            <Link
              href="/teacher/content/packs/new"
              className="block rounded-md px-3 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-800"
            >
              Create Learning Sequence
            </Link>
          </div>
        </details>
      </section>

      <section
        aria-labelledby="browse-heading"
        className="space-y-4"
      >
        <h3
          id="browse-heading"
          className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Browse the library
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          {browseAreas.map((area) => {
            const count =
              area.href ===
              "/teacher/content/capsules"
                ? capsules.length
                : contentPacks.length;

            return (
              <Link
                key={area.href}
                href={area.href}
                className={[
                  "group flex min-w-0 flex-col gap-4",
                  "rounded-xl border border-brand-border",
                  "bg-white p-5 transition-colors sm:p-6",
                  "hover:border-brand-violet/40",
                  "hover:bg-brand-surface",
                  "focus-visible:outline-2",
                  "focus-visible:outline-offset-4",
                  "focus-visible:outline-brand-violet",
                  "dark:border-neutral-800",
                  "dark:bg-neutral-900",
                  "dark:hover:border-neutral-600",
                  "dark:hover:bg-neutral-800",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-brand-surface text-brand-violet dark:bg-neutral-800 dark:text-violet-300"
                  >
                    {area.href ===
                    "/teacher/content/capsules" ? (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-6"
                      >
                        <rect
                          x="3"
                          y="3"
                          width="8"
                          height="8"
                          rx="1.5"
                        />
                        <rect
                          x="13"
                          y="3"
                          width="8"
                          height="8"
                          rx="1.5"
                        />
                        <rect
                          x="3"
                          y="13"
                          width="8"
                          height="8"
                          rx="1.5"
                        />
                        <rect
                          x="13"
                          y="13"
                          width="8"
                          height="8"
                          rx="1.5"
                        />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-6"
                      >
                        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
                        <path d="m3 12 9 5 9-5" />
                        <path d="m3 16 9 5 9-5" />
                      </svg>
                    )}
                  </span>

                  <span className="rounded-full bg-brand-surface px-3 py-1 text-xs font-medium tabular-nums text-brand-muted dark:bg-neutral-800 dark:text-neutral-300">
                    {count}{" "}
                    {count === 1
                      ? "item"
                      : "items"}
                  </span>
                </div>

                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
                    {area.title}
                  </h4>

                  <p className="text-sm leading-6 text-brand-muted dark:text-neutral-400">
                    {area.description}
                  </p>
                </div>

                <span className="mt-auto text-sm font-medium text-brand-deep-navy group-hover:text-brand-violet dark:text-neutral-100">
                  {area.action}

                  <span
                    aria-hidden="true"
                    className="ml-2"
                  >
                    →
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <ContentCatalog
        capsules={capsules}
        contentPacks={contentPacks}
        includeContentPacks={true}
        isDevelopmentPreview={false}
        showCreateButton={false}
        presentation="discover"
      />
    </div>
  );
}
