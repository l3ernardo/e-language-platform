"use client";

import { formatAssignmentDate } from "@/lib/assignments/format-assignment-date";
import { useMemo, useState } from "react";
import { filterLearningAssignments, learningFilters, learningActionLabel, learningStatusLabel, type LearningFilter } from "@/lib/assignments/my-learning-view";
import { StudentEmpty, StudentIcon, StudentLink, StudentMetric, StudentStatus, studentCard, studentFocusRing, studentMuted } from "../components/student-page-ui";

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

const stageLabels = { EXPLORE: "Explore", CONNECT: "Connect", REFLECT: "Reflect", PRACTISE: "Practise" } as const;

export function MaterialList({ assignments }: { assignments: MaterialAssignment[] }) {
  const [filter, setFilter] = useState<LearningFilter>("ALL");
  const filtered = useMemo(() => filterLearningAssignments(assignments, filter), [assignments, filter]);
  const active = assignments.filter(assignment => assignment.status === "ACTIVE");
  const completed = active.filter(assignment => assignment.progress.state === "COMPLETED");
  const inProgress = active.filter(assignment => assignment.progress.state === "IN_PROGRESS");
  const revoked = assignments.length - active.length;

  return (
    <div className="space-y-5">
      <dl aria-label="Material summary" className={`grid grid-cols-2 gap-3 ${revoked ? "lg:grid-cols-4" : "sm:grid-cols-3"}`}>
        <StudentMetric label="To do" value={active.length - completed.length - inProgress.length} />
        <StudentMetric label="In progress" value={inProgress.length} tone="violet" />
        <StudentMetric label="Completed" value={completed.length} tone="green" />
        {revoked > 0 && <StudentMetric label="Revoked" value={revoked} />}
      </dl>
      <section aria-label="Learning status filters" className="flex flex-wrap gap-2">
        {learningFilters.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={`min-h-11 rounded-lg border px-4 py-2 text-sm font-semibold ${studentFocusRing} ${filter === value ? "border-brand-deep-navy bg-brand-deep-navy text-white dark:border-violet-700 dark:bg-violet-700" : "border-brand-border bg-white text-brand-muted hover:bg-[#eeebfa] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}>
            {value === "ALL" ? "All experiences" : label}
          </button>
        ))}
      </section>
      {filtered.length === 0 ? (
        <StudentEmpty title={assignments.length === 0 ? "No assigned learning experiences yet" : "No experiences match this filter"} description={assignments.length === 0 ? "When your teacher assigns Building Blocks, they will appear here." : "Choose another filter to view your assignments."} />
      ) : (
        <ul className="grid gap-3">
          {filtered.map(assignment => {
            const isActive = assignment.status === "ACTIVE";
            const state = assignment.progress.state;
            return (
              <li key={assignment.id} className={studentCard + " space-y-4"}>
                <div className="flex flex-wrap items-start gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#eeebfa] dark:bg-[#28213e]"><StudentIcon name="learning" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#5141a5] dark:text-violet-200">Building Block{assignment.learningCycleStages.length > 0 && " · " + assignment.learningCycleStages.map(stage => stageLabels[stage]).join(" / ")}</p>
                    <h3 className="mt-1 break-words [overflow-wrap:anywhere] text-lg font-bold">{assignment.capsuleTitle}</h3>
                    <p className="mt-0.5 text-xs text-brand-muted dark:text-neutral-400">{assignment.resourceCount} {assignment.resourceCount === 1 ? "resource" : "resources"}{assignment.dueDate ? ` · Due ${formatAssignmentDate(assignment.dueDate)}` : ""}</p>
                  </div>
                  <StudentStatus tone={!isActive ? "neutral" : state === "COMPLETED" ? "green" : state === "IN_PROGRESS" ? "violet" : "neutral"}>{isActive ? learningStatusLabel(state) : "Revoked"}</StudentStatus>
                </div>
                {assignment.capsuleDescription && <p className={studentMuted + " whitespace-pre-wrap break-words [overflow-wrap:anywhere]"}>{assignment.capsuleDescription}</p>}
                {assignment.instructions && <div className="rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800"><p className="text-xs font-bold">Teacher instructions</p><p className={studentMuted + " mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere]"}>{assignment.instructions}</p></div>}
                {isActive && (
                  <div className="flex flex-col gap-3 border-t border-brand-border pt-3 dark:border-neutral-800 sm:flex-row sm:items-end">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div role="progressbar" aria-label={`${assignment.capsuleTitle} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={assignment.progress.completionPercentage} className="h-2 overflow-hidden rounded-full bg-[#eeebfa] dark:bg-neutral-800">
                        <div className={`h-full rounded-full ${state === "COMPLETED" ? "bg-emerald-600" : "bg-[#6650df]"}`} style={{ width: `${assignment.progress.completionPercentage}%` }} />
                      </div>
                      <p className="text-xs text-brand-muted dark:text-neutral-400"><span className="font-bold text-brand-deep-navy dark:text-neutral-100">{assignment.progress.completionPercentage}%</span> completed</p>
                    </div>
                    <StudentLink href={`/student/materials/${encodeURIComponent(assignment.id)}`} primary={state !== "COMPLETED"} className="shrink-0">{learningActionLabel(state)}</StudentLink>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
