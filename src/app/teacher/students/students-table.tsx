"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import type { StudentDirectoryItem } from "@/lib/students/student-directory";

type AcademicStatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "ARCHIVED" | "NOT_ACTIVE";
type LearningStatusFilter = "ALL" | "ON_TRACK" | "NEEDS_ATTENTION" | "NO_ACTIVE_LEARNING";

const inputClass =
  "min-h-11 w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm text-brand-text outline-offset-2 placeholder:text-brand-muted focus-visible:outline-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

const learningStatusPresentation = {
  ON_TRACK: {
    label: "On track",
    className: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  },
  NEEDS_ATTENTION: {
    label: "Needs attention",
    className: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  NO_ACTIVE_LEARNING: {
    label: "No active learning",
    className: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
  },
} as const;

function resolveAcademicStatus(value: string | null): AcademicStatusFilter {
  if (value === "ACTIVE" || value === "INACTIVE" || value === "ARCHIVED" || value === "NOT_ACTIVE") {
    return value;
  }
  return "ALL";
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ST";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function profilePath(studentId: string) {
  return `/teacher/students/${encodeURIComponent(studentId)}`;
}

function StudentIdentity({ student }: { student: StudentDirectoryItem }) {
  const academicDetails = [
    student.learningLanguage,
    student.proficiencyLevel,
  ].filter(Boolean).join(" · ");

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        aria-hidden="true"
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#eeebfa] text-sm font-bold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200"
      >
        {initials(student.name)}
      </div>
      <div className="min-w-0 space-y-1">
        <Link
          href={profilePath(student.id)}
          className="block break-words text-sm font-semibold text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        >
          {student.name}
        </Link>
        <p className="break-words text-xs text-brand-muted dark:text-neutral-400">
          {academicDetails || "Language and level not recorded"}
        </p>
        <span className="inline-block rounded-full bg-brand-surface px-2 py-0.5 text-[11px] font-medium text-brand-muted dark:bg-neutral-800 dark:text-neutral-300">
          {academicStatusLabels[student.status]}
        </span>
      </div>
    </div>
  );
}

const academicStatusLabels = { ACTIVE: "Active", INACTIVE: "Inactive", ARCHIVED: "Archived" } as const;

function ProfileLink({ student }: { student: StudentDirectoryItem }) {
  return <Link href={profilePath(student.id)} aria-label={`View profile for ${student.name}`} className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-brand-border px-3 text-xs font-semibold text-[#5141a5] hover:border-brand-violet hover:bg-[#eeebfa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-violet-300 dark:hover:bg-violet-950">
    View profile <span aria-hidden="true">›</span>
  </Link>;
}

function LearningStatus({ student }: { student: StudentDirectoryItem }) {
  const presentation = learningStatusPresentation[student.learningStatus];

  return (
    <div className="space-y-1">
      <p className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${presentation.className}`}>
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
        {presentation.label}
      </p>
      <p className="text-xs text-brand-muted dark:text-neutral-400">
        {student.learningStatusDetail}
      </p>
    </div>
  );
}

export function StudentsTable({ students }: { students: StudentDirectoryItem[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("ALL");
  const [learningStatus, setLearningStatus] = useState<LearningStatusFilter>("ALL");

  const proficiencyLevels = useMemo(
    () => Array.from(new Set(
      students
        .map((student) => student.proficiencyLevel?.trim())
        .filter((value): value is string => Boolean(value)),
    )).sort((left, right) => left.localeCompare(right)),
    [students],
  );

  const academicStatus = resolveAcademicStatus(searchParams.get("status"));

  function changeAcademicStatus(nextStatus: AcademicStatusFilter) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextStatus === "ALL") params.delete("status");
    else params.set("status", nextStatus);

    const query = params.toString();
    router.replace(query ? `/teacher/students?${query}` : "/teacher/students", {
      scroll: false,
    });
  }

  function clearFilters() {
    setSearch("");
    setLevel("ALL");
    setLearningStatus("ALL");
    changeAcademicStatus("ALL");
  }

  const filteredStudents = students.filter((student) => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const matchesSearch = !normalizedSearch || [
      student.name,
      student.preferredName,
      student.email,
      student.learningLanguage,
      student.proficiencyLevel,
      student.currentFocus,
    ].some((value) => value?.toLocaleLowerCase().includes(normalizedSearch));

    const matchesAcademicStatus =
      academicStatus === "ALL" || (academicStatus === "NOT_ACTIVE" ? student.status !== "ACTIVE" : student.status === academicStatus);
    const matchesLevel =
      level === "ALL" || student.proficiencyLevel === level;
    const matchesLearningStatus =
      learningStatus === "ALL" || student.learningStatus === learningStatus;

    return matchesSearch && matchesAcademicStatus && matchesLevel && matchesLearningStatus;
  });

  const onTrackCount = students.filter((student) => student.learningStatus === "ON_TRACK").length;
  const needsAttentionCount = students.filter((student) => student.learningStatus === "NEEDS_ATTENTION").length;
  const hasFilters =
    search.trim().length > 0 ||
    level !== "ALL" ||
    academicStatus !== "ALL" ||
    learningStatus !== "ALL";

  return (
    <div className="min-w-0 space-y-5">
      <section aria-label="Student learning summary" className="grid gap-3 @min-[36rem]:grid-cols-3">
        {([
          { label: "Total students", count: students.length, tone: "bg-[#eeebfa] text-[#5141a5] dark:bg-violet-950 dark:text-violet-200", path: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8" },
          { label: "On track", count: onTrackCount, tone: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300", path: "M20 11a8 8 0 1 1-5-7.4 M8 11l4 4 9-10" },
          { label: "Need attention", count: needsAttentionCount, tone: "bg-[#fbf0d8] text-[#79510e] dark:bg-amber-950 dark:text-amber-300", path: "M12 3 2 21h20z M12 9v5 M12 17h.01" },
        ]).map(metric => (
          <div key={metric.label} className="flex min-w-0 items-center gap-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-lg ${metric.tone}`}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={metric.path} /></svg>
            </span>
            <div className="min-w-0">
              <p className="text-xs text-brand-muted dark:text-neutral-400">{metric.label}</p>
              <p className="text-3xl font-bold tracking-tight tabular-nums text-brand-deep-navy dark:text-neutral-100">{metric.count}</p>
            </div>
          </div>
        ))}
      </section>

      <section
        aria-label="Student filters"
        className="grid gap-3 rounded-xl border border-brand-border bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 @min-[32rem]:grid-cols-2 @min-[58rem]:grid-cols-[minmax(180px,1.6fr)_repeat(3,minmax(0,1fr))]"
      >
        <label className="sr-only" htmlFor="student-search">Search students</label>
        <input
          id="student-search"
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search students..."
          className={inputClass}
        />

        <label className="sr-only" htmlFor="student-level">Proficiency level</label>
        <select id="student-level" value={level} onChange={(event) => setLevel(event.target.value)} className={inputClass}>
          <option value="ALL">All levels</option>
          {proficiencyLevels.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>

        <label className="sr-only" htmlFor="student-academic-status">Academic status</label>
        <select
          id="student-academic-status"
          value={academicStatus}
          onChange={(event) => changeAcademicStatus(event.target.value as AcademicStatusFilter)}
          className={inputClass}
        >
          <option value="ALL">All students</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
          <option value="ARCHIVED">Archived</option>
          <option value="NOT_ACTIVE">Inactive or archived</option>
        </select>

        <label className="sr-only" htmlFor="student-learning-status">Learning status</label>
        <select
          id="student-learning-status"
          value={learningStatus}
          onChange={(event) => setLearningStatus(event.target.value as LearningStatusFilter)}
          className={inputClass}
        >
          <option value="ALL">All learning statuses</option>
          <option value="ON_TRACK">On track</option>
          <option value="NEEDS_ATTENTION">Needs attention</option>
          <option value="NO_ACTIVE_LEARNING">No active learning</option>
        </select>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-xs text-brand-muted dark:text-neutral-400">
          Showing {filteredStudents.length} of {students.length} students
        </p>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="text-xs font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100">
            Clear filters
          </button>
        )}
      </div>

      {filteredStudents.length === 0 ? (
        <section aria-label="Student list empty state" className="rounded-xl border border-dashed border-brand-border bg-brand-surface px-6 py-12 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            {students.length === 0 ? "No students registered yet" : "No matching students"}
          </h2>
          <p className="mt-2 text-sm text-brand-muted dark:text-neutral-400">
            {students.length === 0
              ? "Register your first student to start managing their learning journey."
              : "Try changing your search or filters."}
          </p>
          {students.length === 0 && (
            <Link href="/teacher/students/create" className="mt-4 inline-flex min-h-10 items-center rounded-md bg-brand-deep-navy px-4 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet">
              Register student
            </Link>
          )}
        </section>
      ) : (
        <ul aria-label="Student profiles" className="space-y-3">
          {filteredStudents.map((student) => (
            <li key={student.id} className="grid min-w-0 gap-3 rounded-xl border border-brand-border bg-white p-4 transition-colors hover:border-brand-violet dark:border-neutral-800 dark:bg-neutral-900 @min-[50rem]:min-h-24 @min-[50rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1fr)_auto] @min-[50rem]:items-center @min-[50rem]:gap-5 @min-[50rem]:px-5">
              <StudentIdentity student={student} />
              <div className="min-w-0 space-y-1 border-t border-brand-border pt-3 dark:border-neutral-800 @min-[50rem]:border-0 @min-[50rem]:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">Current focus</p>
                <p className="break-words text-sm text-brand-text dark:text-neutral-300">
                  {student.currentFocus || <span className="text-brand-muted dark:text-neutral-400">Not recorded</span>}
                </p>
              </div>
              <LearningStatus student={student} />
              <div className="justify-self-start @min-[50rem]:justify-self-end"><ProfileLink student={student} /></div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
