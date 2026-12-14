import type {
  PackPedagogicalSummary,
} from "@/lib/content/content-pack-pedagogy";

const tagClass =
  "max-w-full break-words rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300";

function MetadataGroup({
  label,
  values,
}: {
  label: string;
  values: readonly string[];
}) {
  if (values.length === 0) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-2">
      <h4 className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
        {label}
      </h4>

      <ul className="flex flex-wrap gap-1.5">
        {values.map((value) => (
          <li
            key={value}
            className={tagClass}
          >
            {value}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ContentPackPedagogy({
  summary,
  compact = false,
}: {
  summary: PackPedagogicalSummary;
  compact?: boolean;
}) {
  const hasMetadata =
    summary.levels.length > 0 ||
    summary.skills.length > 0 ||
    summary.audiences.length > 0 ||
    summary.learningOutcomes.length > 0 ||
    summary.topics.length > 0;

  if (!hasMetadata) {
    return compact ? null : (
      <section className="space-y-2 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="font-semibold">
          Pedagogical overview
        </h3>

        <p className="text-sm text-neutral-500">
          No pedagogical metadata is available
          for the member capsules yet.
        </p>
      </section>
    );
  }

  if (compact) {
    return (
      <div className="space-y-3">
        <MetadataGroup
          label="Levels covered"
          values={summary.levels}
        />

        <MetadataGroup
          label="Skills covered"
          values={summary.skills}
        />

        <MetadataGroup
          label="Audiences"
          values={summary.audiences}
        />

        {summary.learningOutcomes.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-medium text-neutral-500">
              Member learning outcome
            </p>

            <p className="line-clamp-2 break-words text-sm">
              {summary.learningOutcomes[0]}
            </p>

            {summary.learningOutcomes.length > 1 && (
              <p className="text-xs text-neutral-500">
                +{summary.learningOutcomes.length - 1} more
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      aria-label="Pedagogical overview"
      className="space-y-5 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900 sm:p-6"
    >
      <div className="space-y-1">
        <h3 className="font-semibold">
          Pedagogical overview
        </h3>

        <p className="text-sm text-neutral-500">
          Derived from the current member capsules.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <MetadataGroup
          label="Levels covered"
          values={summary.levels}
        />

        <MetadataGroup
          label="Skills covered"
          values={summary.skills}
        />

        <MetadataGroup
          label="Audiences"
          values={summary.audiences}
        />

        <MetadataGroup
          label="Topics"
          values={summary.topics}
        />
      </div>

      {summary.learningOutcomes.length > 0 && (
        <div className="space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <h4 className="text-sm font-semibold">
            Member learning outcomes
          </h4>

          <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
            {summary.learningOutcomes.map(
              (outcome) => (
                <li
                  key={outcome}
                  className="break-words"
                >
                  {outcome}
                </li>
              ),
            )}
          </ul>
        </div>
      )}
    </section>
  );
}