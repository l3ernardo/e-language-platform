"use client";

import { formatAssignmentDate } from "@/lib/assignments/format-assignment-date";
import { useMemo, useState } from "react";
import { filterLearningAssignments, learningFilters, learningActionLabel, learningStatusLabel, type LearningFilter } from "@/lib/assignments/my-learning-view";
import { StudentEmpty, StudentIcon, StudentLink, StudentStatus, studentFocusRing, studentMuted } from "../components/student-page-ui";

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

type FeedbackItem = {
  lessonId: string;
  title: string;
  timeZone: string;
  lessonDate: string;
  publishedAt: string;
  strengths: string | null;
  areasForImprovement: string | null;
  nextSteps: string | null;
};

const stageLabels = { EXPLORE: "Explore", CONNECT: "Connect", REFLECT: "Reflect", PRACTISE: "Practise" } as const;
const cardClass = "min-w-0 rounded-xl border border-brand-border bg-white p-4 text-brand-text dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100";
const sectionTitle = "text-base font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100";
const quietLabel = "text-[11px] font-bold uppercase tracking-[0.08em] text-brand-muted dark:text-neutral-400";

function FeedbackPanel({ feedback }: { feedback: FeedbackItem | null }) {
  return (
    <section aria-labelledby="latest-feedback-heading" className={cardClass + " flex flex-col gap-3"}>
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-[#f6f7fb] dark:bg-neutral-800"><StudentIcon name="feedback" /></span>
        <div className="min-w-0">
          <h2 id="latest-feedback-heading" className={sectionTitle}>Latest Class Feedback</h2>
          <p className="text-xs text-brand-muted dark:text-neutral-400">Your teacher&apos;s latest feedback</p>
        </div>
      </div>
      {feedback ? (
        <>
          <div>
            <h3 className="text-sm font-bold">{feedback.title}</h3>
            <p className="mt-0.5 text-xs text-brand-muted dark:text-neutral-400">
              <time dateTime={feedback.lessonDate}>{new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: feedback.timeZone }).format(new Date(feedback.lessonDate))}</time>
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-[#e3f4e9] p-3 text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200">
              <p className="text-xs font-bold">Strengths</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5">{feedback.strengths || "No strengths were included in this feedback."}</p>
            </div>
            <div className="rounded-lg bg-[#fbf0d8] p-3 text-[#79510e] dark:bg-amber-950 dark:text-amber-200">
              <p className="text-xs font-bold">Areas for improvement</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5">{feedback.areasForImprovement || "No improvement areas were included in this feedback."}</p>
            </div>
          </div>
          <StudentLink href={`/student/lessons/${feedback.lessonId}#teacher-feedback-heading`} className="self-start">View full feedback</StudentLink>
        </>
      ) : (
        <div className="rounded-lg bg-brand-surface p-3 dark:bg-neutral-800">
          <p className="text-sm font-medium">Your feedback will appear here</p>
          <p className={studentMuted + " mt-1"}>After your teacher publishes feedback from a class, you can review your strengths and next steps.</p>
          <StudentLink href="/student/feedback" className="mt-2 self-start">View feedback</StudentLink>
        </div>
      )}
    </section>
  );
}

function LearningGps({ currentFocus, feedback }: { currentFocus: string | null; feedback: FeedbackItem | null }) {
  return (
    <section aria-labelledby="learning-gps-heading" className="flex min-w-0 flex-col gap-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-[#eeebfa] dark:bg-[#28213e]"><StudentIcon name="focus" /></span>
        <div>
          <h2 id="learning-gps-heading" className={sectionTitle}>Learning GPS</h2>
          <p className="text-xs text-brand-muted dark:text-neutral-400">Your personal learning direction</p>
        </div>
      </div>
      <div className="rounded-lg bg-[#eeebfa] p-3 dark:bg-[#28213e]">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#5141a5] dark:text-violet-200">Current focus</p>
        <p className="mt-1 text-sm font-bold text-brand-deep-navy dark:text-neutral-100">{currentFocus || "Your learning focus is taking shape"}</p>
        <p className="mt-1 text-xs leading-5 text-brand-muted dark:text-neutral-300">
          {feedback?.nextSteps || "Your teacher's recommendations and learning priorities will guide your next steps."}
        </p>
      </div>
      {feedback ? <StudentLink href={`/student/lessons/${feedback.lessonId}#teacher-feedback-heading`} className="self-start">Explore next steps</StudentLink> : <StudentLink href="/student/lessons" className="self-start">View my classes</StudentLink>}
    </section>
  );
}

function LearningCard({ assignment }: { assignment: MaterialAssignment }) {
  const state = assignment.progress.state;
  const stages = assignment.learningCycleStages.map(stage => stageLabels[stage]).join(" · ");
  return (
    <li className={cardClass + " flex flex-col gap-3"}>
      <div className="flex items-start gap-3">
        <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#eeebfa] dark:bg-[#28213e]"><StudentIcon name="learning" /></div>
        <div className="min-w-0 flex-1">
          <p className={quietLabel}>Learning experience{stages ? " · " + stages : ""}</p>
          <h3 className="mt-1 break-words text-sm font-bold leading-5">{assignment.capsuleTitle}</h3>
          <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">{assignment.resourceCount} {assignment.resourceCount === 1 ? "activity" : "activities"}{assignment.dueDate ? " · Due " + formatAssignmentDate(assignment.dueDate) : ""}</p>
        </div>
      </div>
      {assignment.capsuleDescription && <p className="line-clamp-2 text-xs leading-5 text-brand-muted dark:text-neutral-400">{assignment.capsuleDescription}</p>}
      {assignment.instructions && <p className="rounded-lg bg-brand-surface p-2.5 text-xs leading-5 text-brand-muted dark:bg-neutral-800 dark:text-neutral-300"><span className="font-bold text-brand-text dark:text-neutral-100">Teacher note: </span>{assignment.instructions}</p>}
      <div className="mt-auto space-y-2 border-t border-brand-border pt-3 dark:border-neutral-800">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-brand-muted dark:text-neutral-400">{learningStatusLabel(state)}</span>
          <span className="text-xs font-bold tabular-nums text-brand-deep-navy dark:text-neutral-100">{assignment.progress.completionPercentage}%</span>
        </div>
        <div role="progressbar" aria-label={`${assignment.capsuleTitle} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={assignment.progress.completionPercentage} className="h-1.5 overflow-hidden rounded-full bg-[#eeebfa] dark:bg-neutral-800">
          <div className={`h-full rounded-full ${state === "COMPLETED" ? "bg-emerald-600" : "bg-brand-violet"}`} style={{ width: `${assignment.progress.completionPercentage}%` }} />
        </div>
        <StudentLink href={`/student/materials/${encodeURIComponent(assignment.id)}`} primary={state !== "COMPLETED"} className="w-full">
          {learningActionLabel(state)}
        </StudentLink>
      </div>
    </li>
  );
}

export function MaterialList({
  assignments,
  currentFocus = null,
  feedback = [],
}: {
  assignments: MaterialAssignment[];
  currentFocus?: string | null;
  feedback?: FeedbackItem[];
}) {
  const [filter, setFilter] = useState<LearningFilter>("ALL");
  const filtered = useMemo(() => filterLearningAssignments(assignments, filter), [assignments, filter]);
  const active = assignments.filter(assignment => assignment.status === "ACTIVE");
  const completed = active.filter(assignment => assignment.progress.state === "COMPLETED");
  const inProgress = active.filter(assignment => assignment.progress.state === "IN_PROGRESS");
  const latestFeedback = feedback[0] ?? null;
  const unfinished = active.filter(assignment => assignment.progress.state !== "COMPLETED");
  const featured = unfinished.find(assignment => assignment.progress.state === "IN_PROGRESS") ?? unfinished[0] ?? null;
  const activeVisible = filtered.filter(assignment => assignment.status === "ACTIVE" && assignment.progress.state !== "COMPLETED");
  const completedVisible = filtered.filter(assignment => assignment.status === "ACTIVE" && assignment.progress.state === "COMPLETED");
  const archivedVisible = filtered.filter(assignment => assignment.status === "REVOKED");

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="grid gap-3 rounded-xl border border-brand-border bg-white p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-5 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="min-w-0">
          <p className={quietLabel}>Your learning plan</p>
          <h2 className="mt-1 text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Keep building your English skills</h2>
          <p className={studentMuted + " mt-1"}>{active.length} active learning {active.length === 1 ? "experience" : "experiences"} · {inProgress.length} in progress · {completed.length} completed</p>
        </div>
        <StudentLink href="/student/lessons" className="justify-self-start sm:justify-self-end">View my classes</StudentLink>
      </section>

      <section aria-labelledby="featured-learning-heading" className="rounded-xl border border-[#d9d2f5] bg-[#eeebfa] p-4 sm:flex sm:items-center sm:justify-between sm:gap-5 sm:px-5 dark:border-[#45366a] dark:bg-[#28213e]">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#5141a5] dark:text-violet-200">Current learning suggestion</p>
          <h2 id="featured-learning-heading" className="mt-1 text-lg font-bold text-brand-deep-navy dark:text-neutral-100">{featured ? featured.capsuleTitle : "Your next learning step"}</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-brand-muted dark:text-neutral-300">{featured ? featured.capsuleDescription || "Continue with this learning experience and keep your progress moving forward." : "Your teacher's next assigned learning experience will appear here."}</p>
        </div>
        {featured ? <StudentLink href={`/student/materials/${encodeURIComponent(featured.id)}`} primary className="mt-3 w-full shrink-0 sm:mt-0 sm:w-auto">{learningActionLabel(featured.progress.state)}</StudentLink> : <StudentLink href="/student/lessons" primary className="mt-3 w-full shrink-0 sm:mt-0 sm:w-auto">View my classes</StudentLink>}
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <FeedbackPanel feedback={latestFeedback} />
        <LearningGps currentFocus={currentFocus} feedback={latestFeedback} />
      </div>

      <section aria-labelledby="learning-experiences-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="learning-experiences-heading" className="text-lg font-bold text-brand-deep-navy dark:text-neutral-100">Your Learning Experiences</h2>
            <p className="text-xs text-brand-muted dark:text-neutral-400">Pick up where you left off or explore an activity again.</p>
          </div>
          <span className="text-xs font-semibold text-brand-muted dark:text-neutral-400">{active.length} active</span>
        </div>
        <div aria-label="Filter learning experiences" className="flex flex-wrap gap-2">
          {learningFilters.map(({ value, label }) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-semibold ${studentFocusRing} ${filter === value ? "border-brand-deep-navy bg-brand-deep-navy text-white dark:border-violet-700 dark:bg-violet-700" : "border-brand-border bg-white text-brand-muted hover:bg-brand-surface dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}>
              {value === "ALL" ? "All experiences" : label}
            </button>
          ))}
        </div>
        {activeVisible.length > 0 ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeVisible.map(assignment => <LearningCard key={assignment.id} assignment={assignment} />)}
          </ul>
        ) : filter !== "COMPLETED" ? (
          <StudentEmpty title={assignments.length === 0 ? "No assigned learning experiences yet" : "No experiences match this filter"} description={assignments.length === 0 ? "When your teacher assigns a learning experience, it will appear here." : "Choose another filter to view your learning experiences."} />
        ) : null}
      </section>

      {(completedVisible.length > 0 || archivedVisible.length > 0) && (
        <section aria-labelledby="completed-learning-heading" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="completed-learning-heading" className="flex items-center gap-2 text-base font-bold text-brand-deep-navy dark:text-neutral-100"><StudentIcon name="learning" /> Completed Learning</h2>
              <p className="text-xs text-brand-muted dark:text-neutral-400">Review experiences you have already completed.</p>
            </div>
            <span className="text-xs font-semibold text-brand-muted dark:text-neutral-400">{completedVisible.length + archivedVisible.length}</span>
          </div>
          <div className="divide-y divide-brand-border overflow-hidden rounded-xl border border-brand-border bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {completedVisible.map(assignment => (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#e3f4e9] text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200"><StudentIcon name="learning" className="text-current" /></span>
                  <div className="min-w-0"><p className="break-words text-sm font-semibold">{assignment.capsuleTitle}</p><p className="text-xs text-brand-muted dark:text-neutral-400">100% completed</p></div>
                </div>
                <StudentLink href={`/student/materials/${encodeURIComponent(assignment.id)}`}>Review</StudentLink>
              </div>
            ))}
            {archivedVisible.map(assignment => (
              <div key={assignment.id} className="flex flex-wrap items-center justify-between gap-3 p-3.5">
                <div className="min-w-0"><p className="break-words text-sm font-semibold">{assignment.capsuleTitle}</p><p className="text-xs text-brand-muted dark:text-neutral-400">No longer assigned</p></div>
                <StudentStatus>Archived</StudentStatus>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
