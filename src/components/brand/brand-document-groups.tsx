import type { BrandDocumentGroup } from "@/lib/brand/types";
import { BrandStatusBadge } from "./brand-status-badge";

export function BrandDocumentGroups({
  groups,
}: {
  groups: readonly BrandDocumentGroup[];
}) {
  return (
    <div className="divide-y divide-brand-border rounded-xl border border-brand-border bg-white px-5 sm:px-7">
      {groups.map((group) => (
        <section
          aria-labelledby={`${group.id}-heading`}
          className="py-7"
          key={group.id}
        >
          <h2
            className="text-xl font-bold text-brand-text sm:text-2xl"
            id={`${group.id}-heading`}
          >
            {group.title}
          </h2>
          {group.summary && (
            <p className="mt-2 max-w-3xl leading-7 text-brand-muted">
              {group.summary}
            </p>
          )}
          {group.source && (
            <p className="mt-2 text-xs text-brand-muted">Source: {group.source}</p>
          )}
          <dl className="mt-3 divide-y divide-brand-border">
            {group.entries.map((entry) => (
              <div
                className="grid gap-2 py-4 sm:grid-cols-[minmax(11rem,0.35fr)_minmax(0,1fr)] sm:gap-6"
                key={entry.id}
              >
                <dt className="flex flex-wrap items-center gap-2 self-start font-semibold text-brand-text">
                  <span>{entry.label}</span>
                  <BrandStatusBadge status={entry.status} />
                </dt>
                <dd className="max-w-3xl text-sm leading-6 text-brand-text">
                  <p>{entry.content}</p>
                  {entry.note && (
                    <p className="mt-2 text-sm text-brand-muted">{entry.note}</p>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
