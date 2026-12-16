
"use client";

import { useState } from "react";
import Link from "next/link";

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

type StatusFilter = "ALL" | AcademicStatus | "NOT_ACTIVE";

const statusStyles: Record<
  AcademicStatus,
  string
> = {
  ACTIVE:
    "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",

  INACTIVE:
    "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",

  ARCHIVED:
    "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
};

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

  NOT_ACTIVE:
    "text-amber-700 dark:text-amber-400",
};

const inputClass =
  "w-full rounded-md border border-neutral-300 " +
  "bg-transparent px-3 py-2.5 text-sm " +
  "focus-visible:outline-2 dark:border-neutral-700";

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

  if (normalized === "NOT_ACTIVE") {
    return "NOT_ACTIVE";
  }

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
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-sm font-semibold dark:bg-neutral-800"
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
      <span
        className={`inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${
          statusStyles[student.status]
        }`}
      >
        {STATUS_LABELS[student.status]}
      </span>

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
    <li className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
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
  const [level, setLevel] = useState("ALL");

  const proficiencyLevels = Array.from(
    new Set(
      students
        .map((student) => student.proficiencyLevel?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).sort((left, right) => left.localeCompare(right));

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
    setLevel("ALL");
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
        (status === "NOT_ACTIVE"
          ? student.status !== "ACTIVE"
          : student.status === status);

      const matchesLevel =
        level === "ALL" ||
        (student.proficiencyLevel ?? "").trim() === level;

      return matchesSearch && matchesStatus && matchesLevel;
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
      status: "NOT_ACTIVE",
      label: "Inactive or archived",
      value: students.filter(
        (student) => student.status !== "ACTIVE",
      ).length,
    },
  ];

  const hasFilters =
    status !== "ALL" ||
    level !== "ALL" ||
    search.trim().length > 0;

  return (
    <div className="min-w-0 space-y-6">
      <section
        aria-label="Student status summary"
        className="grid gap-3 sm:grid-cols-3"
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
              className={`rounded-lg border bg-white p-4 text-left transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-neutral-900 dark:hover:bg-neutral-800 sm:p-5 ${
                selected
                  ? "border-neutral-900 ring-1 ring-neutral-900 dark:border-white dark:ring-white"
                  : "border-neutral-200 dark:border-neutral-800"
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
        className="space-y-4 rounded-lg border border-neutral-200 p-5 dark:border-neutral-800"
      >
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="space-y-2">
            <label
              htmlFor="student-search"
              className="block text-sm font-medium"
            >
              Search students
            </label>

            <input
              id="student-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search name, email or phone..."
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="student-status"
              className="block text-sm font-medium"
            >
              Academic status
            </label>

            <select
              id="student-status"
              value={status}
              onChange={(event) =>
                changeStatus(
                  resolveStatusFilter(
                    event.target.value,
                  ),
                )
              }
              className={inputClass}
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

              <option value="NOT_ACTIVE">
                Inactive or archived
              </option>
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="student-level"
              className="block text-sm font-medium"
            >
              Proficiency level
            </label>

            <select
              id="student-level"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className={inputClass}
            >
              <option value="ALL">All levels</option>
              {proficiencyLevels.map((proficiencyLevel) => (
                <option key={proficiencyLevel} value={proficiencyLevel}>
                  {proficiencyLevel}
                </option>
              ))}
            </select>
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
          className="space-y-3 rounded-lg border border-dashed border-neutral-300 p-10 text-center dark:border-neutral-700"
        >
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
              className={profileLinkClass}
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
          <div className="hidden overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900 lg:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Student profiles
              </caption>

              <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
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
                      className="whitespace-nowrap px-4 py-4 font-medium"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {filteredStudents.map(
                  (student) => (
                    <tr
                      key={student.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <td className="min-w-48 px-4 py-4 align-top">
                        <StudentIdentity
                          student={student}
                        />
                      </td>

                      <td className="px-4 py-4 align-top">
                        <p className="break-words">
                          {student.phone || "—"}
                        </p>
                      </td>

                      <td className="px-4 py-4 align-top">
                        <AcademicLevel
                          student={student}
                        />
                      </td>

                      <td className="px-4 py-4 align-top">
                        <StudentStatus
                          student={student}
                        />
                      </td>

                      <td className="px-4 py-4 align-top">
                        <PlatformAccountStatus
                          student={student}
                        />
                      </td>

                      <td className="px-4 py-4 align-top">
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
