
import { ContentTypeIcon } from "./content-type-icon";

import type {
  CapsuleCatalogSummary,
} from "@/lib/content/content-catalog";

export function ContentSummary({
  summary,
}: {
  summary: CapsuleCatalogSummary;
}) {
  const metrics = [
    {
      label: "Total Building Blocks",
      icon: "block" as const,
      value: summary.total,
    },
    {
      label: "Published",
      icon: "published" as const,
      value: summary.published,
    },
    {
      label: "Drafts",
      icon: "draft" as const,
      value: summary.draft,
    },
    {
      label: "Archived",
      icon: "archived" as const,
      value: summary.archived,
    },
  ];

  return (
    <section aria-label="Content library summary">
      <dl className="grid grid-cols-1 gap-3 @min-[26rem]:grid-cols-2 @min-[60rem]:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="relative min-w-0 rounded-xl border border-brand-border bg-white p-4 pl-16 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <dt className="text-xs font-medium text-brand-muted dark:text-neutral-400">
              <span className="absolute left-4 top-1/2 -translate-y-1/2"><ContentTypeIcon kind={metric.icon} compact /></span>
              {metric.label}
            </dt>

            <dd className="text-3xl font-bold tracking-tight tabular-nums text-brand-deep-navy dark:text-neutral-100">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
