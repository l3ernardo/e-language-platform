"use client";

import Link from "next/link";
import { formatAssignmentDate } from "@/lib/assignments/format-assignment-date";
import { useMemo, useState } from "react";
import { filterLearningAssignments, learningFilters, learningActionLabel, learningStatusLabel, type LearningFilter } from "@/lib/assignments/my-learning-view";

type MaterialAssignment = {
  id: string;
  capsuleTitle: string;
  capsuleDescription: string | null;
  learningCycleStages: ("EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE")[];
  resourceCount: number;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  progress: {
    state: "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
    completionPercentage: number;
  };
};

const stageLabels = {
  EXPLORE: "Explore",
  CONNECT: "Connect",
  REFLECT: "Reflect",
  PRACTISE: "Practise",
} as const;

export function MaterialList({
  assignments,
}: {
  assignments: MaterialAssignment[];
}) {
  const [filter, setFilter] = useState<LearningFilter>("ALL");
  const filtered = useMemo(() => filterLearningAssignments(assignments, filter), [assignments, filter]);

  const active = assignments.filter((assignment) => assignment.status === "ACTIVE");
  const completed = active.filter((assignment) => assignment.progress.state === "COMPLETED");
  const inProgress = active.filter((assignment) => assignment.progress.state === "IN_PROGRESS");

  return (
    <div className="space-y-8">
      <section aria-label="Material summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="To do" value={active.length - completed.length - inProgress.length} />
        <SummaryCard label="In progress" value={inProgress.length} />
        <SummaryCard label="Completed" value={completed.length} />
        <SummaryCard
          label="Revoked"
          value={assignments.filter((assignment) => assignment.status === "REVOKED").length}
        />
      </section>

      <section aria-label="Learning status filters" className="flex flex-wrap gap-2">
        {learningFilters.map(({ value, label }) => (
          <button
            aria-pressed={filter === value}
            className={`min-h-10 rounded-md border px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet ${
              filter === value
                ? "border-brand-deep-navy bg-brand-deep-navy text-white"
                : "border-brand-border bg-white text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
            }`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </section>

      {filtered.length === 0 ? (
        <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
          No learning experiences match this filter.
        </p>
      ) : (
        <ul className="grid gap-4">
          {filtered.map((assignment) => (
            <li
              className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
              key={assignment.id}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-3xl space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                      {assignment.capsuleTitle}
                    </h3>
                    {assignment.status === "REVOKED" ? (
                      <span className="rounded-full bg-brand-surface px-2 py-1 text-xs font-medium text-brand-muted dark:bg-neutral-800 dark:text-neutral-300">
                        Revoked
                      </span>
                    ) : null}
                  </div>
                  {assignment.capsuleDescription ? (
                    <p className="text-sm leading-6 text-brand-muted dark:text-neutral-300">
                      {assignment.capsuleDescription}
                    </p>
                  ) : null}
                  {assignment.learningCycleStages.length > 0 ? (
                    <p className="text-xs font-medium text-brand-muted dark:text-neutral-400">
                      {assignment.learningCycleStages.map((stage) => stageLabels[stage]).join(" · ")}
                    </p>
                  ) : null}
                  {assignment.instructions ? (
                    <p className="text-sm text-brand-text dark:text-neutral-300">
                      <span className="font-medium text-brand-deep-navy dark:text-neutral-100">Teacher instructions:</span>{" "}
                      {assignment.instructions}
                    </p>
                  ) : null}
                  <p className="text-xs text-brand-muted dark:text-neutral-400">
                    {assignment.resourceCount}{" "}
                    {assignment.resourceCount === 1 ? "resource" : "resources"}
                    {assignment.dueDate
                      ? ` · Due ${formatAssignmentDate(assignment.dueDate)}`
                      : ""}
                  </p>
                </div>
                {assignment.status === "ACTIVE" ? (
                  <div className="min-w-36 space-y-3 sm:w-56 sm:shrink-0">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <span className={assignment.progress.state === "COMPLETED" ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-brand-muted dark:text-neutral-300"}>
                          {learningStatusLabel(assignment.progress.state)}
                        </span>
                        <span className="font-semibold text-brand-deep-navy dark:text-neutral-100">{assignment.progress.completionPercentage}%</span>
                      </div>
                      <div role="progressbar" aria-label={`${assignment.capsuleTitle} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={assignment.progress.completionPercentage} className="h-2 overflow-hidden rounded-full bg-brand-border dark:bg-neutral-800">
                        <div className={`h-full rounded-full ${assignment.progress.state === "COMPLETED" ? "bg-emerald-600" : "bg-brand-violet"}`} style={{ width: `${assignment.progress.completionPercentage}%` }} />
                      </div>
                    </div>
                    <Link
                      className="inline-flex min-h-10 items-center justify-center rounded-md bg-brand-deep-navy px-3 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                      href={`/student/materials/${encodeURIComponent(assignment.id)}`}
                    >
                      {learningActionLabel(assignment.progress.state)}
                    </Link>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-sm font-medium text-brand-muted dark:text-neutral-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">{value}</p>
    </div>
  );
}
