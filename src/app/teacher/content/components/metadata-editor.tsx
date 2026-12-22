
"use client";

import {
  getMetadataTermKey,
  normalizeMetadataTerms,
  resolveAuthenticMaterial,
  type PedagogicalMetadata,
} from "@/lib/content/content-metadata";

import {
  CONTENT_LEVELS,
  CONTENT_DURATION_OPTIONS,
  PEDAGOGICAL_SOURCE_LABELS,
  getPedagogicalResourceTypeOptions,
  PEDAGOGICAL_RESOURCE_TYPE_LABELS,
  getPedagogicalSourceOptions,
  getTaxonomySkillOptions,
  type PedagogicalSource,
  type PedagogicalResourceType,
} from "@/lib/content/content-taxonomy";

const fieldClass =
  "w-full min-w-0 rounded-lg border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:opacity-70 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100";

const listFields = [
  {
    key: "learningObjectives",
    label: "Learning outcomes",
    description: "One learning outcome per line.",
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

type FilterOption = {
  value: string;
  label: string;
};

function MetadataSelect({
  label,
  value,
  options,
  placeholder,
  readOnly,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly FilterOption[];
  placeholder: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
        {label}
      </span>

      <select
        disabled={readOnly}
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className={fieldClass}
      >
        <option value="">
          {placeholder}
        </option>

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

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
      <span className="text-sm font-medium text-brand-text dark:text-neutral-200">
        {label}
      </span>

      <span className="block text-xs text-brand-muted dark:text-neutral-400">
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

function ClassificationOption({
  label,
  checked,
  readOnly,
  onChange,
}: {
  label: string;
  checked: boolean;
  readOnly: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={[
        "flex items-center gap-3 rounded-lg border p-3 text-sm text-brand-text transition-colors dark:text-neutral-200",
        checked
          ? "border-brand-violet bg-brand-surface dark:border-violet-400 dark:bg-neutral-800"
          : "border-brand-border hover:bg-brand-surface/60 dark:border-neutral-800 dark:hover:bg-neutral-800",
      ].join(" ")}
    >
      <input
        type="checkbox"
        disabled={readOnly}
        checked={checked}
        onChange={(event) =>
          onChange(event.target.checked)
        }
      />

      <span>{label}</span>
    </label>
  );
}

export function MetadataEditor({
  metadata,
  onChange,
  readOnly = false,
}: {
  metadata: PedagogicalMetadata;
  onChange: (
    metadata: PedagogicalMetadata,
  ) => void;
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

  const authenticity =
    resolveAuthenticMaterial(metadata);

  function updateSource(
    value: string,
  ) {
    if (readOnly) return;

    const source =
      value === ""
        ? null
        : (value as PedagogicalSource);

    const nextMetadata: PedagogicalMetadata = {
      ...metadata,
      pedagogicalSource: source,
    };

    // Preserve historical authenticity when the
    // teacher explicitly reclassifies the source.
    if (
      metadata.pedagogicalSource ===
        "AUTHENTIC_MATERIAL" &&
      source !== "AUTHENTIC_MATERIAL" &&
      typeof metadata.isAuthenticMaterial !==
        "boolean"
    ) {
      nextMetadata.isAuthenticMaterial = true;
    }

    onChange(nextMetadata);
  }

  const skills =
    getTaxonomySkillOptions(metadata.skills);

  const selectedResourceTypes =
    metadata.pedagogicalResourceTypes ?? [];

  const levelOptions =
    normalizeMetadataTerms([
      ...CONTENT_LEVELS,
      ...metadata.proficiency.map(
        (reference) => reference.level,
      ),
    ]);

  function toggleSkill(
    skill: string,
    checked: boolean,
  ) {
    const key = getMetadataTermKey(skill);

    const remaining =
      metadata.skills.filter(
        (value) =>
          getMetadataTermKey(value) !== key,
      );

    update(
      "skills",
      checked
        ? [...remaining, skill]
        : remaining,
    );
  }

  function toggleResourceType(
    type: PedagogicalResourceType,
    checked: boolean,
  ) {
    const remaining =
      selectedResourceTypes.filter(
        (value) => value !== type,
      );

    update(
      "pedagogicalResourceTypes",
      checked
        ? [...remaining, type]
        : remaining,
    );
  }

  const durationOptions = [
    ...CONTENT_DURATION_OPTIONS,
  ] as number[];

  if (
    metadata.estimatedDurationMinutes !== null &&
    !durationOptions.includes(
      metadata.estimatedDurationMinutes,
    )
  ) {
    durationOptions.push(
      metadata.estimatedDurationMinutes,
    );
  }

  durationOptions.sort((a, b) => a - b);

  return (
    <section className="space-y-6">
      <header>
        <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Pedagogical metadata
        </h3>

        <p className="mt-1 text-sm leading-6 text-brand-muted dark:text-neutral-400">
          Classify this material for discovery,
          reuse and future learning pathways.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-sm font-medium text-brand-text dark:text-neutral-200">
            Category
          </p>

          <p className={`${fieldClass} bg-brand-surface dark:bg-neutral-900`}>
            Building Block
          </p>
        </div>

        <MetadataSelect
          label="Source"
          value={
            metadata.pedagogicalSource ?? ""
          }
          options={getPedagogicalSourceOptions(
            metadata.pedagogicalSource,
          ).map((source) => ({
            value: source,
            label:
              PEDAGOGICAL_SOURCE_LABELS[source],
          }))}
          placeholder="Select source"
          readOnly={readOnly}
          onChange={updateSource}
        />

        <div className="space-y-2">
          <MetadataSelect
            label="Authentic material"
            value={
              authenticity === null
                ? ""
                : String(authenticity)
            }
            options={[
              {
                value: "true",
                label: "Yes",
              },
              {
                value: "false",
                label: "No",
              },
            ]}
            placeholder="Not classified"
            readOnly={readOnly}
            onChange={(value) =>
              update(
                "isAuthenticMaterial",
                value === ""
                  ? null
                  : value === "true",
              )
            }
          />

          <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
            Material originally produced for
            real-world communication rather than
            language instruction. Independent of
            content source.
          </p>

          {metadata.pedagogicalSource ===
            "AUTHENTIC_MATERIAL" && (
            <p className="text-xs leading-5 text-amber-700 dark:text-amber-300">
              Historical source classification.
              Select a current source to
              classify provenance separately.
            </p>
          )}
        </div>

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

        <MetadataSelect
          label="Duration"
          value={
            metadata.estimatedDurationMinutes
              ?.toString() ?? ""
          }
          options={durationOptions.map(
            (minutes) => ({
              value: String(minutes),
              label: `${minutes} minutes`,
            }),
          )}
          placeholder="Select duration"
          readOnly={readOnly}
          onChange={(value) =>
            update(
              "estimatedDurationMinutes",
              value === ""
                ? null
                : Number(value),
            )
          }
        />
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
          Skills
        </legend>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <ClassificationOption
              key={getMetadataTermKey(skill)}
              label={skill}
              checked={metadata.skills.some(
                (value) =>
                  getMetadataTermKey(value) ===
                  getMetadataTermKey(skill),
              )}
              readOnly={readOnly}
              onChange={(checked) =>
                toggleSkill(skill, checked)
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
          Resource types
        </legend>

        <p className="text-xs text-brand-muted dark:text-neutral-400">
          Select the pedagogical resource types
          represented in this material.
        </p>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {getPedagogicalResourceTypeOptions(selectedResourceTypes).map(
            (type) => (
              <ClassificationOption
                key={type}
                label={
                  PEDAGOGICAL_RESOURCE_TYPE_LABELS[
                    type
                  ]
                }
                checked={
                  selectedResourceTypes.includes(
                    type,
                  )
                }
                readOnly={readOnly}
                onChange={(checked) =>
                  toggleResourceType(
                    type,
                    checked,
                  )
                }
              />
            ),
          )}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
          Level
        </legend>

        {metadata.proficiency.map(
          (reference, index) => (
            <div
              key={index}
              className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <label className="space-y-1">
                <span className="block text-xs text-brand-muted dark:text-neutral-400">
                  Framework
                </span>

                <input
                  disabled={readOnly}
                  maxLength={100}
                  value={reference.framework}
                  placeholder="CEFR"
                  className={fieldClass}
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
                />
              </label>
              <MetadataSelect
                label="Level"
                value={reference.level}
                placeholder="Select level"
                options={levelOptions.map(
                  (level) => ({
                    value: level,
                    label: level,
                  }),
                )}
                readOnly={readOnly}
                onChange={(value) =>
                  update(
                    "proficiency",
                    metadata.proficiency.map(
                      (item, itemIndex) =>
                        itemIndex === index
                          ? {
                              ...item,
                              level: value,
                            }
                          : item,
                    ),
                  )
                }
              />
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
                  className="rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
                  framework: "CEFR",
                  level: "",
                },
              ])
            }
            className="rounded-lg border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            + Add level
          </button>
        )}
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
