
"use client";

import { useState } from "react";
import Link from "next/link";

import type { ManagedStudent } from "@/lib/students/student-management";

const statusStyles = {
  ACTIVE:
    "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  INACTIVE:
    "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  ARCHIVED:
    "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
};

const statusLabels = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
};

export function StudentsTable({
  students,
  initialStatus = "ALL",
}: {
  students: ManagedStudent[];
  initialStatus?:
    | "ALL"
    | "ACTIVE"
    | "INACTIVE"
    | "ARCHIVED";
}) {
  const [search, setSearch] = useState("");

  const [status, setStatus] =
    useState<string>(initialStatus);

  const query = search.trim().toLowerCase();

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(query) ||
      (student.email ?? "").toLowerCase().includes(query) ||
      (student.phone ?? "").toLowerCase().includes(query);

    const matchesStatus =
      status === "ALL" || student.status === status;

    return matchesSearch && matchesStatus;
  });

  const counters = [
    {
      label: "Total students",
      value: students.length,
    },
    {
      label: "Active",
      value: students.filter(
        (student) => student.status === "ACTIVE",
      ).length,
    },
    {
      label: "Inactive",
      value: students.filter(
        (student) => student.status === "INACTIVE",
      ).length,
    },
    {
      label: "Archived",
      value: students.filter(
        (student) => student.status === "ARCHIVED",
      ).length,
    },
  ];

  const inputClass =
    "w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-sm dark:border-neutral-700";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {counters.map((counter) => (
          <div
            key={counter.label}
            className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <p className="text-sm text-neutral-500">
              {counter.label}
            </p>

            <p className="mt-2 text-3xl font-semibold">
              {counter.value}
            </p>
          </div>
        ))}
      </div>

      <section
        aria-label="Student filters"
        className="space-y-4 rounded-lg border border-neutral-200 p-5 dark:border-neutral-800"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="student-search"
              className="block text-sm font-medium"
            >
              Search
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
                setStatus(event.target.value)
              }
              className={inputClass}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-neutral-500">
            Showing {filteredStudents.length} of{" "}
            {students.length} students
          </p>

          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatus("ALL");
            }}
            className="text-sm font-medium underline"
          >
            Clear filters
          </button>
        </div>
      </section>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
            <tr>
              {[
                "Student",
                "Phone",
                "Academic status",
                "Platform account",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="whitespace-nowrap px-5 py-4 font-medium"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {filteredStudents.map((student) => (
              <tr
                key={student.id}
                className="hover:bg-neutral-50 dark:hover:bg-neutral-800"
              >
                <td className="px-5 py-4">
                  <p className="font-medium">
                    {student.name}
                  </p>

                  <p className="break-all text-xs text-neutral-500">
                    {student.email || "No email"}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4">
                  {student.phone || "—"}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                      statusStyles[student.status]
                    }`}
                  >
                    {statusLabels[student.status]}
                  </span>
                </td>

                <td className="px-5 py-4 text-xs text-neutral-500">
                  {student.userId
                    ? "Account linked"
                    : "Not configured"}
                </td>

                <td className="px-5 py-4">
                  <Link
                    href={`/teacher/students/${student.id}`}
                    className="whitespace-nowrap rounded-md border border-neutral-300 px-3 py-2 text-xs font-medium dark:border-neutral-700"
                  >
                    View profile
                  </Link>
                </td>
              </tr>
            ))}

            {filteredStudents.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-12 text-center text-neutral-500"
                >
                  {students.length === 0
                    ? "No students registered yet."
                    : "No matching students."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
