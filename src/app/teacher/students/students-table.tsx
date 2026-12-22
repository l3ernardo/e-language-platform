"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import type { StudentDirectoryItem } from "@/lib/students/student-directory";

type AcademicStatusFilter = "ALL" | "ACTIVE" | "INACTIVE" | "ARCHIVED" | "NOT_ACTIVE";
type LearningStatusFilter = "ALL" | "ON_TRACK" | "NEEDS_ATTENTION" | "NO_ACTIVE_LEARNING";

const inputClass =
  "min-h-10 w-full rounded-md border border-brand-border bg-white px-3 py-2 text-sm text-brand-text outline-offset-2 placeholder:text-brand-muted focus-visible:outline-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

const learningStatusPresentation = {
  ON_TRACK: {
    label: "On track",
    className: "text-emerald-700 dark:text-emerald-400",
  },
  NEEDS_ATTENTION: {
    label: "Needs attention",
    className: "text-amber-700 dark:text-amber-400",
  },
  NO_ACTIVE_LEARNING: {
    label: "No active learning",
    className: "text-neutral-500 dark:text-neutral-400",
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
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-surface text-xs font-semibold text-brand-violet dark:bg-neutral-800 dark:text-neutral-200"
      >
        {initials(student.name)}
      </div>
      <div className="min-w-0 space-y-1">
        <Link
          href={profilePath(student.id)}
          className="block truncate text-sm font-semibold text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        >
          {student.name}
        </Link>
        <p className="truncate text-xs text-brand-muted dark:text-neutral-400">
          {academicDetails || "Language and level not recorded"}
        </p>
      </div>
    </div>
  );
}

function LearningStatus({ student }: { student: StudentDirectoryItem }) {
  const presentation = learningStatusPresentation[student.learningStatus];

  return (
    <div className="space-y-1">
      <p className={`text-sm font-semibold ${presentation.className}`}>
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
      <section aria-label="Student learning summary" className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-brand-border bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-xs text-brand-muted dark:text-neutral-400">Total students</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-brand-deep-navy dark:text-neutral-100">
            {students.length}
          </p>
        </div>
        <div className="rounded-xl border border-brand-border bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-xs text-brand-muted dark:text-neutral-400">On track</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {onTrackCount}
          </p>
        </div>
        <div className="rounded-xl border border-brand-border bg-white px-5 py-4 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-xs text-brand-muted dark:text-neutral-400">Need attention</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-amber-700 dark:text-amber-400">
            {needsAttentionCount}
          </p>
        </div>
      </section>

      <section
        aria-label="Student filters"
        className="grid gap-3 rounded-xl border border-brand-border bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 sm:grid-cols-2 xl:grid-cols-[minmax(220px,1.6fr)_repeat(3,minmax(140px,1fr))]"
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
        <>
          <section aria-label="Students" className="hidden overflow-hidden rounded-xl border border-brand-border bg-white dark:border-neutral-800 dark:bg-neutral-900 lg:block">
            <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1fr)] gap-5 border-b border-brand-border px-5 py-3 text-[10px] font-semibold uppercase tracking-wide text-brand-muted dark:border-neutral-800 dark:text-neutral-400">
              <span>Student</span>
              <span>Current focus</span>
              <span>Learning status</span>
            </div>
            <ul className="divide-y divide-brand-border dark:divide-neutral-800">
              {filteredStudents.map((student) => (
                <li key={student.id} className="grid min-h-[76px] grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-5 px-5 py-3 transition-colors hover:bg-brand-surface dark:hover:bg-neutral-800/50">
                  <StudentIdentity student={student} />
                  <p className="min-w-0 break-words text-sm text-brand-text dark:text-neutral-300">
                    {student.currentFocus || <span className="text-brand-muted dark:text-neutral-400">Not recorded</span>}
                  </p>
                  <LearningStatus student={student} />
                </li>
              ))}
            </ul>
          </section>

          <ul aria-label="Student profiles" className="space-y-2 lg:hidden">
            {filteredStudents.map((student) => (
              <li key={student.id} className="space-y-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                <StudentIdentity student={student} />
                <div className="grid grid-cols-2 gap-4 border-t border-brand-border pt-3 dark:border-neutral-800">
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">Current focus</p>
                    <p className="break-words text-sm text-brand-text dark:text-neutral-300">
                      {student.currentFocus || "Not recorded"}
                    </p>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-brand-muted dark:text-neutral-400">Learning status</p>
                    <LearningStatus student={student} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
