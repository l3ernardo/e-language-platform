
"use client";

import {
  LEARNING_CYCLE_STAGES,
} from "@/lib/content/content-metadata";

import type {
  PedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  LEARNING_CYCLE_STAGE_LABELS,
} from "@/lib/content/content-catalog";

const fieldClass =
  "w-full min-w-0 rounded-md border border-neutral-300 bg-white px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950";

const listFields = [
  {
    key: "learningObjectives",
    label: "Learning objectives",
    description: "One objective per line.",
  },
  {
    key: "skills",
    label: "Skills",
    description: "One skill per line.",
  },
  {
    key: "topics",
    label: "Topics",
    description: "One topic per line.",
  },
  {
    key: "audiences",
    label: "Target audiences",
    description: "One audience per line.",
  },
  {
    key: "keywords",
    label: "Keywords",
    description: "One keyword per line.",
  },
] as const;

function MetadataListField({
  label,
  description,
  values,
  onChange,
  readOnly,
}: {
  label: string;
  description: string;
  values: string[];
  onChange: (values: string[]) => void;
  readOnly: boolean;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium">
        {label}
      </span>

      <span className="block text-xs text-neutral-500">
        {description}
      </span>

      <textarea
        rows={3}
        disabled={readOnly}
        value={values.join("\n")}
        onChange={(event) =>
          onChange(
            event.target.value.split("\n"),
          )
        }
        onBlur={() =>
          onChange(
            values
              .map((value) => value.trim())
              .filter(Boolean),
          )
        }
        className={fieldClass}
      />
    </label>
  );
}

export function MetadataEditor({
  metadata,
  onChange,
  readOnly = false,
}: {
  metadata: PedagogicalMetadata;
  onChange: (metadata: PedagogicalMetadata) => void;
  readOnly?: boolean;
}) {
  function update<
    Key extends keyof PedagogicalMetadata,
  >(
    key: Key,
    value: PedagogicalMetadata[Key],
  ) {
    if (readOnly) return;

    onChange({
      ...metadata,
      [key]: value,
    });
  }

  return (
    <section className="space-y-6">
      <header>
        <h3 className="text-lg font-semibold">
          Pedagogical metadata
        </h3>

        <p className="mt-1 text-sm leading-6 text-neutral-600 dark:text-neutral-400">
          Classify this capsule for discovery,
          reuse and future learning pathways.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium">
            Language identifier
          </span>

          <input
            disabled={readOnly}
            maxLength={100}
            value={metadata.languageCode ?? ""}
            placeholder="en, pt-BR, es..."
            onChange={(event) =>
              update(
                "languageCode",
                event.target.value || null,
              )
            }
            className={fieldClass}
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium">
            Estimated duration (minutes)
          </span>

          <input
            disabled={readOnly}
            type="number"
            min={1}
            max={1440}
            step={1}
            value={
              metadata.estimatedDurationMinutes
              ?? ""
            }
            onChange={(event) =>
              update(
                "estimatedDurationMinutes",
                event.target.value === ""
                  ? null
                  : Number(event.target.value),
              )
            }
            className={fieldClass}
          />
        </label>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">
          Proficiency references
        </legend>

        {metadata.proficiency.map(
          (reference, index) => (
            <div
              key={index}
              className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <label className="space-y-1">
                <span className="block text-xs">
                  Framework
                </span>

                <input
                  disabled={readOnly}
                  maxLength={100}
                  placeholder="CEFR"
                  value={reference.framework}
                  onChange={(event) =>
                    update(
                      "proficiency",
                      metadata.proficiency.map(
                        (item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                framework:
                                  event.target.value,
                              }
                            : item,
                      ),
                    )
                  }
                  className={fieldClass}
                />
              </label>

              <label className="space-y-1">
                <span className="block text-xs">
                  Level
                </span>

                <input
                  disabled={readOnly}
                  maxLength={100}
                  placeholder="A1"
                  value={reference.level}
                  onChange={(event) =>
                    update(
                      "proficiency",
                      metadata.proficiency.map(
                        (item, itemIndex) =>
                          itemIndex === index
                            ? {
                                ...item,
                                level:
                                  event.target.value,
                              }
                            : item,
                      ),
                    )
                  }
                  className={fieldClass}
                />
              </label>

              {!readOnly && (
                <button
                  type="button"
                  onClick={() =>
                    update(
                      "proficiency",
                      metadata.proficiency.filter(
                        (_, itemIndex) =>
                          itemIndex !== index,
                      ),
                    )
                  }
                  className="rounded-md border border-neutral-300 px-3 py-2 text-sm dark:border-neutral-700"
                >
                  Remove
                </button>
              )}
            </div>
          ),
        )}

        {!readOnly && (
          <button
            type="button"
            disabled={
              metadata.proficiency.length >= 20
            }
            onClick={() =>
              update("proficiency", [
                ...metadata.proficiency,
                {
                  framework: "",
                  level: "",
                },
              ])
            }
            className="rounded-md border border-neutral-300 px-3 py-2 text-sm disabled:opacity-40 dark:border-neutral-700"
          >
            + Add proficiency reference
          </button>
        )}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">
          Learning Cycle suitability
        </legend>

        <div className="grid gap-2 sm:grid-cols-2">
          {LEARNING_CYCLE_STAGES.map((stage) => (
            <label
              key={stage}
              className="flex items-center gap-3 rounded-md border border-neutral-200 p-3 text-sm dark:border-neutral-800"
            >
              <input
                type="checkbox"
                disabled={readOnly}
                checked={
                  metadata.learningCycleStages
                    .includes(stage)
                }
                onChange={(event) =>
                  update(
                    "learningCycleStages",
                    event.target.checked
                      ? [
                          ...metadata.learningCycleStages,
                          stage,
                        ]
                      : metadata.learningCycleStages
                          .filter(
                            (value) => value !== stage,
                          ),
                  )
                }
              />

              {LEARNING_CYCLE_STAGE_LABELS[stage]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {listFields.map((field) => (
          <MetadataListField
            key={field.key}
            label={field.label}
            description={field.description}
            values={metadata[field.key]}
            readOnly={readOnly}
            onChange={(values) =>
              update(field.key, values)
            }
          />
        ))}
      </div>
    </section>
  );
}
