"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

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
  const [filter, setFilter] = useState<
    "ALL" | "EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE"
  >("ALL");

  const filtered = useMemo(
    () =>
      filter === "ALL"
        ? assignments
        : assignments.filter(
            (assignment) =>
              assignment.status === "ACTIVE" &&
              assignment.learningCycleStages.includes(filter),
          ),
    [assignments, filter],
  );

  const active = assignments.filter((assignment) => assignment.status === "ACTIVE");
  const completed = active.filter((assignment) => assignment.progress.state === "COMPLETED");
  const inProgress = active.filter((assignment) => assignment.progress.state === "IN_PROGRESS");

  return (
    <div className="space-y-8">
      <section aria-label="Material summary" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="Active" value={active.length} />
        <SummaryCard label="In progress" value={inProgress.length} />
        <SummaryCard label="Completed" value={completed.length} />
        <SummaryCard
          label="Revoked"
          value={assignments.filter((assignment) => assignment.status === "REVOKED").length}
        />
      </section>

      <section aria-label="Learning Cycle filters" className="flex flex-wrap gap-2">
        {(["ALL", "EXPLORE", "CONNECT", "REFLECT", "PRACTISE"] as const).map((value) => (
          <button
            aria-pressed={filter === value}
            className={`min-h-10 rounded-md border px-3 py-2 text-sm font-medium ${
              filter === value
                ? "border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950"
                : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:bg-neutral-800"
            }`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {value === "ALL" ? "All" : stageLabels[value]}
          </button>
        ))}
      </section>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-neutral-200 bg-white p-5 text-sm text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
          No materials match this Learning Cycle filter.
        </p>
      ) : (
        <ul className="grid gap-4">
          {filtered.map((assignment) => (
            <li
              className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
              key={assignment.id}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-3xl space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{assignment.capsuleTitle}</h3>
                    {assignment.status === "REVOKED" ? (
                      <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                        Revoked
                      </span>
                    ) : null}
                  </div>
                  {assignment.capsuleDescription ? (
                    <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                      {assignment.capsuleDescription}
                    </p>
                  ) : null}
                  {assignment.learningCycleStages.length > 0 ? (
                    <p className="text-xs font-medium text-neutral-500">
                      {assignment.learningCycleStages.map((stage) => stageLabels[stage]).join(" · ")}
                    </p>
                  ) : null}
                  {assignment.instructions ? (
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">
                      <span className="font-medium">Teacher instructions:</span>{" "}
                      {assignment.instructions}
                    </p>
                  ) : null}
                  <p className="text-xs text-neutral-500">
                    {assignment.resourceCount}{" "}
                    {assignment.resourceCount === 1 ? "resource" : "resources"}
                    {assignment.dueDate
                      ? ` · Due ${formatDate(assignment.dueDate)}`
                      : ""}
                  </p>
                </div>
                {assignment.status === "ACTIVE" ? (
                  <div className="min-w-36 space-y-3 sm:text-right">
                    <p className="text-sm font-semibold">
                      {assignment.progress.completionPercentage}% complete
                    </p>
                    <Link
                      className="inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                      href={`/student/materials/${encodeURIComponent(assignment.id)}`}
                    >
                      {assignment.progress.state === "NOT_STARTED"
                        ? "Start learning"
                        : assignment.progress.state === "COMPLETED"
                          ? "Review completed materials"
                          : "Continue learning"}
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
    <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950">
      <p className="text-sm font-medium text-neutral-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{value}</p>
    </div>
  );
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}
