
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
    title: "Learning Capsules",
    description:
      "Find reusable learning materials for your teaching practice.",
    action: "Browse capsules",
  },
  {
    href: "/teacher/content/packs",
    title: "Content Packs",
    description:
      "Explore collections of connected learning materials.",
    action: "Browse content packs",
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
        className="space-y-3 rounded-xl bg-brand-charcoal p-6 text-white sm:p-8"
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          Content Library
        </p>

        <h2
          id="discover-heading"
          className="text-3xl font-semibold tracking-tight"
        >
          Discover
        </h2>

        <p className="max-w-2xl text-sm leading-6 text-neutral-300">
          Find learning content, explore
          your library and discover materials
          for your next teaching experience.
        </p>
      </section>

      <section
        aria-labelledby="browse-heading"
        className="space-y-4"
      >
        <h3
          id="browse-heading"
          className="text-lg font-semibold"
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
                  "rounded-xl border border-workspace-border",
                  "bg-workspace-surface p-5 transition-colors sm:p-6",
                  "hover:border-brand",
                  "hover:bg-neutral-50",
                  "focus-visible:outline-2",
                  "focus-visible:outline-offset-4",
                  "dark:border-neutral-800",
                  "dark:bg-neutral-900",
                  "dark:hover:border-neutral-600",
                  "dark:hover:bg-neutral-800",
                ].join(" ")}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-brand-charcoal dark:bg-brand-accent dark:text-brand-charcoal"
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

                  <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium tabular-nums text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                    {count}{" "}
                    {count === 1
                      ? "item"
                      : "items"}
                  </span>
                </div>

                <div className="space-y-2">
                  <h4 className="text-lg font-semibold">
                    {area.title}
                  </h4>

                  <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
                    {area.description}
                  </p>
                </div>

                <span className="mt-auto text-sm font-semibold text-brand-charcoal dark:text-neutral-100">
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
