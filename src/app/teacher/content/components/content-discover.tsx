
import Link from "next/link";
import { ContentTypeIcon } from "./content-type-icon";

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
    icon: "block",
  },
  {
    href: "/teacher/content/packs",
    title: "Learning Sequences",
    description:
      "Explore collections of connected learning materials.",
    action: "Browse Learning Sequences",
    icon: "sequence",
  },
  {
    href: "/teacher/content/assets",
    title: "My Stuff",
    description: "Upload and organize your reusable teaching files.",
    action: "Open My Stuff",
    icon: "files",
  },
] as const;

export function ContentDiscover({
  capsules,
  contentPacks,
}: ContentDiscoverProps) {
  return (
    <div className="min-w-0 space-y-6">
      <section
        aria-labelledby="discover-heading"
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div className="min-w-0 flex-1 basis-80 space-y-2">
          <h2
            id="discover-heading"
            className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100"
          >
            Discover
          </h2>

          <p className="max-w-2xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
            Find learning content, explore
            your library and discover materials
            for your next teaching experience.
          </p>
        </div>

        <details className="relative max-w-full shrink-0">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true">+</span> Quick add
            <span aria-hidden="true">▾</span>
          </summary>

          <div className="absolute left-0 z-20 mt-2 w-60 @min-[34rem]:left-auto @min-[34rem]:right-0 rounded-xl border border-brand-border bg-white p-1 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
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
            <Link href="/teacher/content/assets" className="block rounded-lg px-3 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand-violet dark:text-neutral-100 dark:hover:bg-neutral-800">
              Upload learning material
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

        <div className="grid gap-3 @min-[34rem]:grid-cols-2 @min-[55rem]:grid-cols-3">
          {browseAreas.map((area) => {
            const count = area.icon === "block"
              ? capsules.length
              : area.icon === "sequence"
                ? contentPacks.length
                : null;

            return (
              <Link
                key={area.href}
                href={area.href}
                className={[
                  "group flex min-w-0 flex-col gap-4",
                  "rounded-xl border border-brand-border",
                  "bg-white p-4 transition-colors sm:p-5",
                  "hover:border-brand-violet/40",
                  "hover:bg-[#f5f4fa]",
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
                  <ContentTypeIcon kind={area.icon} />
                  {count !== null && (
                    <span className="rounded-full bg-[#f5f4fa] px-3 py-1 text-xs font-medium tabular-nums text-brand-muted dark:bg-neutral-800 dark:text-neutral-300">
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <h4 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
                    {area.title}
                  </h4>

                  <p className="text-sm leading-6 text-brand-muted dark:text-neutral-400">
                    {area.description}
                  </p>
                </div>

                <span className="mt-auto text-sm font-semibold text-[#5141a5] group-hover:underline dark:text-violet-200">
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
