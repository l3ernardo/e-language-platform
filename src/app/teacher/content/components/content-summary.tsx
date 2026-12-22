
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
      label: "Total capsules",
      value: summary.total,
    },
    {
      label: "Published",
      value: summary.published,
    },
    {
      label: "Drafts",
      value: summary.draft,
    },
    {
      label: "Archived",
      value: summary.archived,
    },
  ];

  return (
    <section aria-label="Content library summary">
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="space-y-2 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <dt className="text-sm font-medium text-brand-muted dark:text-neutral-400">
              {metric.label}
            </dt>

            <dd className="text-3xl font-semibold tracking-tight tabular-nums text-brand-deep-navy dark:text-neutral-100">
              {metric.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
