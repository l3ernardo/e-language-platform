
"use client";

import { useState } from "react";
import { buttonStyles, IconCircle } from "@/app/components/ui/primitives";
import Link from "next/link";
import { Input, Select, StatusBadge, tableStyles, emptyStateClass } from "@/app/components/ui/controls";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import type {
  ManagedStudent,
} from "@/lib/students/student-management";

import {
  STATUS_LABELS,
  STATUS_REASON_LABELS,
  type AcademicStatus,
} from "@/lib/students/student-status-domain";

type StudentListItem = Pick<
  ManagedStudent,
  | "id"
  | "name"
  | "preferredName"
  | "email"
  | "phone"
  | "learningLanguage"
  | "proficiencyLevel"
  | "status"
  | "statusReason"
  | "userId"
>;

type StatusFilter = "ALL" | AcademicStatus;

const statusTones = { ACTIVE: "success", INACTIVE: "warning", ARCHIVED: "neutral" } as const;

const counterStyles: Record<
  StatusFilter,
  string
> = {
  ALL:
    "text-neutral-900 dark:text-white",

  ACTIVE:
    "text-green-700 dark:text-green-400",

  INACTIVE:
    "text-amber-700 dark:text-amber-400",

  ARCHIVED:
    "text-neutral-600 dark:text-neutral-400",
};


const profileLinkClass =
  "inline-flex min-h-10 items-center justify-center " +
  "rounded-md border border-neutral-300 px-3 py-2 " +
  "text-xs font-medium hover:bg-neutral-100 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "dark:border-neutral-700 dark:hover:bg-neutral-800";

function resolveStatusFilter(
  value: string | null,
): StatusFilter {
  const normalized = value?.toUpperCase();

  if (
    normalized === "ACTIVE" ||
    normalized === "INACTIVE" ||
    normalized === "ARCHIVED"
  ) {
    return normalized;
  }

  return "ALL";
}

function getInitials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "ST";
  }

  if (parts.length === 1) {
    return parts[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    parts[0][0] +
    parts[parts.length - 1][0]
  ).toUpperCase();
}

function studentProfilePath(
  studentId: string,
) {
  return `/teacher/students/${encodeURIComponent(studentId)}`;
}

function StudentIdentity({
  student,
}: {
  student: StudentListItem;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div
        aria-hidden="true"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-accent-soft text-sm font-semibold text-brand-charcoal dark:bg-brand-accent"
      >
        {getInitials(student.name)}
      </div>

      <div className="min-w-0 space-y-1">
        <Link
          href={studentProfilePath(student.id)}
          className="break-words font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {student.name}
        </Link>

        {student.preferredName &&
          student.preferredName !==
            student.name && (
            <p className="break-words text-xs text-neutral-500">
              Preferred name:{" "}
              {student.preferredName}
            </p>
          )}

        <p className="break-all text-xs text-neutral-500">
          {student.email || "No email"}
        </p>
      </div>
    </div>
  );
}

function AcademicLevel({
  student,
}: {
  student: StudentListItem;
}) {
  return (
    <div className="space-y-1 text-sm">
      {student.learningLanguage && (
        <p className="break-words">
          {student.learningLanguage}
        </p>
      )}

      {student.proficiencyLevel && (
        <p className="break-words text-xs text-neutral-500">
          {student.proficiencyLevel}
        </p>
      )}

      {!student.learningLanguage &&
        !student.proficiencyLevel && (
          <span className="text-xs text-neutral-500">
            Not recorded
          </span>
        )}
    </div>
  );
}

function StudentStatus({
  student,
}: {
  student: StudentListItem;
}) {
  return (
    <div className="space-y-2">
      <StatusBadge tone={statusTones[student.status]}>
        {STATUS_LABELS[student.status]}
      </StatusBadge>

      {student.statusReason && (
        <p className="max-w-48 break-words text-xs text-neutral-500">
          {
            STATUS_REASON_LABELS[
              student.statusReason
            ]
          }
        </p>
      )}
    </div>
  );
}

function PlatformAccountStatus({
  student,
}: {
  student: StudentListItem;
}) {
  return (
    <span className="text-xs text-neutral-500">
      {student.userId
        ? "Account linked"
        : "Not configured"}
    </span>
  );
}

function MobileStudentCard({
  student,
}: {
  student: StudentListItem;
}) {
  return (
    <li className="space-y-4 rounded-xl border border-workspace-border bg-workspace-surface p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <StudentIdentity student={student} />

      <dl className="grid grid-cols-2 gap-4 border-t border-neutral-200 pt-4 text-sm dark:border-neutral-800">
        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-neutral-500">
            Academic status
          </dt>

          <dd>
            <StudentStatus student={student} />
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-neutral-500">
            Language and level
          </dt>

          <dd>
            <AcademicLevel student={student} />
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-neutral-500">
            Phone
          </dt>

          <dd className="break-words">
            {student.phone || "Not provided"}
          </dd>
        </div>

        <div className="min-w-0 space-y-1">
          <dt className="text-xs text-neutral-500">
            Platform account
          </dt>

          <dd>
            <PlatformAccountStatus
              student={student}
            />
          </dd>
        </div>
      </dl>

      <Link
        href={studentProfilePath(student.id)}
        aria-label={`View profile for ${student.name}`}
        className={`${profileLinkClass} w-full`}
      >
        View profile
      </Link>
    </li>
  );
}

export function StudentsTable({
  students,
}: {
  students: StudentListItem[];
}) {
  const router = useRouter();

  const searchParams = useSearchParams();

  const [search, setSearch] = useState("");

  const status = resolveStatusFilter(
    searchParams.get("status"),
  );

  function changeStatus(
    nextStatus: StatusFilter,
  ) {
    const params = new URLSearchParams(
      searchParams.toString(),
    );

    if (nextStatus === "ALL") {
      params.delete("status");
    } else {
      params.set("status", nextStatus);
    }

    const query = params.toString();

    router.replace(
      query
        ? `/teacher/students?${query}`
        : "/teacher/students",

      { scroll: false },
    );
  }

  function clearFilters() {
    setSearch("");
    changeStatus("ALL");
  }

  const query = search.trim().toLowerCase();

  const filteredStudents = students.filter(
    (student) => {
      const matchesSearch = [
        student.name,
        student.preferredName,
        student.email,
        student.phone,
      ].some((value) =>
        (value ?? "")
          .toLowerCase()
          .includes(query),
      );

      const matchesStatus =
        status === "ALL" ||
        student.status === status;

      return matchesSearch && matchesStatus;
    },
  );

  const counters: {
    status: StatusFilter;
    label: string;
    value: number;
  }[] = [
    {
      status: "ALL",
      label: "Total students",
      value: students.length,
    },

    {
      status: "ACTIVE",
      label: "Active",
      value: students.filter(
        (student) =>
          student.status === "ACTIVE",
      ).length,
    },

    {
      status: "INACTIVE",
      label: "Inactive",
      value: students.filter(
        (student) =>
          student.status === "INACTIVE",
      ).length,
    },

    {
      status: "ARCHIVED",
      label: "Archived",
      value: students.filter(
        (student) =>
          student.status === "ARCHIVED",
      ).length,
    },
  ];

  const hasFilters =
    status !== "ALL" ||
    search.trim().length > 0;

  return (
    <div className="min-w-0 space-y-6">
      <section
        aria-label="Student status summary"
        className="grid grid-cols-2 gap-3 xl:grid-cols-4"
      >
        {counters.map((counter) => {
          const selected =
            status === counter.status;

          return (
            <button
              key={counter.status}
              type="button"
              aria-pressed={selected}
              aria-label={`Filter ${counter.label}: ${counter.value} students`}
              onClick={() =>
                changeStatus(counter.status)
              }
              className={`rounded-xl border bg-workspace-surface p-4 text-left transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-neutral-900 dark:hover:bg-neutral-800 sm:p-5 ${
                selected
                  ? "border-brand-accent ring-1 ring-brand-accent dark:border-brand-accent dark:ring-brand-accent"
                  : "border-workspace-border dark:border-neutral-800"
              }`}
            >
              <p className="text-sm text-neutral-500">
                {counter.label}
              </p>

              <p
                className={`mt-2 text-3xl font-semibold tabular-nums ${
                  counterStyles[counter.status]
                }`}
              >
                {counter.value}
              </p>
            </button>
          );
        })}
      </section>

      <section
        aria-label="Student filters"
        className="space-y-4 rounded-xl border border-workspace-border bg-workspace-surface p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="student-search"
              className="block text-sm font-medium"
            >
              Search students
            </label>

            <Input
              id="student-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search name, email or phone..."
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="student-status"
              className="block text-sm font-medium"
            >
              Academic status
            </label>

            <Select
              id="student-status"
              value={status}
              onChange={(event) =>
                changeStatus(
                  resolveStatusFilter(
                    event.target.value,
                  ),
                )
              }
            >
              <option value="ALL">
                All statuses
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="INACTIVE">
                Inactive
              </option>

              <option value="ARCHIVED">
                Archived
              </option>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            className="text-sm text-neutral-500"
          >
            Showing {filteredStudents.length}
            {" of "}
            {students.length} students
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-10 text-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {filteredStudents.length === 0 ? (
        <section
          aria-label="Student list empty state"
          className={emptyStateClass}
        >
          <div className="flex justify-center"><IconCircle tone="soft"><svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round"><circle cx="10" cy="7" r="4"/><path d="M3 21v-2a7 7 0 0 1 14 0v2M18 8h4m-2-2v4"/></svg></IconCircle></div>
          <h2 className="font-semibold">
            {students.length === 0
              ? "No students registered yet"
              : "No matching students"}
          </h2>

          <p className="text-sm text-neutral-500">
            {students.length === 0
              ? "Register your first student to start managing their academic journey."
              : "Try changing your search or academic status filter."}
          </p>

          {students.length === 0 ? (
            <Link
              href="/teacher/students/create"
              className={buttonStyles.primary}
            >
              Register student
            </Link>
          ) : (
            <button
              type="button"
              onClick={clearFilters}
              className={profileLinkClass}
            >
              Clear filters
            </button>
          )}
        </section>
      ) : (
        <>
          <div className={`${tableStyles.container} hidden lg:block`}>
            <table className={tableStyles.table}>
              <caption className="sr-only">
                Student profiles
              </caption>

              <thead className={tableStyles.head}>
                <tr>
                  {[
                    "Student",
                    "Phone",
                    "Language and level",
                    "Academic status",
                    "Platform account",
                    "Actions",
                  ].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className={tableStyles.heading}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className={tableStyles.body}>
                {filteredStudents.map(
                  (student) => (
                    <tr
                      key={student.id}
                      className={tableStyles.row}
                    >
                      <td className="min-w-48 px-4 py-4 align-top">
                        <StudentIdentity
                          student={student}
                        />
                      </td>

                      <td className={tableStyles.cell}>
                        <p className="break-words">
                          {student.phone || "—"}
                        </p>
                      </td>

                      <td className={tableStyles.cell}>
                        <AcademicLevel
                          student={student}
                        />
                      </td>

                      <td className={tableStyles.cell}>
                        <StudentStatus
                          student={student}
                        />
                      </td>

                      <td className={tableStyles.cell}>
                        <PlatformAccountStatus
                          student={student}
                        />
                      </td>

                      <td className={tableStyles.cell}>
                        <Link
                          href={studentProfilePath(
                            student.id,
                          )}
                          aria-label={`View profile for ${student.name}`}
                          className={`${profileLinkClass} whitespace-nowrap`}
                        >
                          View profile
                        </Link>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>

          <ul
            aria-label="Student profiles"
            className="space-y-3 lg:hidden"
          >
            {filteredStudents.map(
              (student) => (
                <MobileStudentCard
                  key={student.id}
                  student={student}
                />
              ),
            )}
          </ul>
        </>
      )}
    </div>
  );
}
