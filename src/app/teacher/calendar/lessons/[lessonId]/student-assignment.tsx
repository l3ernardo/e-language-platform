
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { assignTeacherLessonStudents } from "@/app/teacher/calendar/lesson-actions";

import type {
  EligibleLessonStudent,
} from "@/lib/booking/lesson-queries";

type StudentAssignmentProps = {
  lessonId: string;
  revision: number;
  capacity: number;
  confirmedCount: number;
  students: EligibleLessonStudent[];
};

export function StudentAssignment({
  lessonId,
  revision,
  capacity,
  confirmedCount,
  students,
}: StudentAssignmentProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] =
    useState<string[]>([]);

  const [pending, setPending] = useState(false);
  const [error, setError] =
    useState<string | null>(null);

  const remainingCapacity = Math.max(
    0,
    capacity - confirmedCount,
  );

  const selectionLimit = Math.min(
    remainingCapacity,
    100,
  );

  const normalizedSearch =
    search.trim().toLowerCase();

  const filteredStudents = students.filter(
    (student) =>
      student.name
        .toLowerCase()
        .includes(normalizedSearch) ||
      student.email
        ?.toLowerCase()
        .includes(normalizedSearch),
  );

  function toggleStudent(studentId: string) {
    setError(null);

    setSelectedIds((current) => {
      if (current.includes(studentId)) {
        return current.filter(
          (id) => id !== studentId,
        );
      }

      if (current.length >= selectionLimit) {
        return current;
      }

      return [...current, studentId];
    });
  }

  async function handleAssignment() {
    if (
      pending ||
      selectedIds.length === 0 ||
      selectedIds.length > selectionLimit
    ) {
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result =
        await assignTeacherLessonStudents({
          lessonId,
          revision,
          studentIds: selectedIds,
        });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setSelectedIds([]);
      router.refresh();
    } catch {
      setError(
        "Unable to assign students. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      aria-labelledby="assignment-heading"
      className="space-y-5 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-2">
        <h3
          id="assignment-heading"
          className="text-lg font-semibold"
        >
          Add students
        </h3>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Select students to confirm their
          participation in this lesson.
        </p>

        <p className="text-sm font-medium">
          {remainingCapacity} available{" "}
          {remainingCapacity === 1
            ? "place"
            : "places"}
        </p>
      </div>

      {remainingCapacity === 0 ? (
        <p className="rounded-md bg-neutral-100 p-3 text-sm dark:bg-neutral-800">
          This lesson has reached its maximum
          capacity.
        </p>
      ) : students.length === 0 ? (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          No eligible students are available
          for assignment.
        </p>
      ) : (
        <fieldset
          disabled={pending}
          className="space-y-4"
        >
          <div className="space-y-2">
            <label
              htmlFor="student-assignment-search"
              className="block text-sm font-medium"
            >
              Search students
            </label>

            <input
              id="student-assignment-search"
              type="search"
              placeholder="Search by name or email"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
            />
          </div>

          {filteredStudents.length === 0 ? (
            <p
              role="status"
              className="text-sm text-neutral-500"
            >
              No matching students.
            </p>
          ) : (
            <ul className="max-h-72 divide-y divide-neutral-200 overflow-y-auto rounded-md border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
              {filteredStudents.map((student) => {
                const selected =
                  selectedIds.includes(student.id);

                const disabled =
                  !selected &&
                  selectedIds.length >=
                    selectionLimit;

                return (
                  <li key={student.id}>
                    <label
                      className={`flex items-center gap-3 p-3 ${
                        disabled
                          ? "opacity-50"
                          : "cursor-pointer hover:bg-neutral-50 dark:hover:bg-neutral-800"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selected}
                        disabled={disabled}
                        onChange={() =>
                          toggleStudent(student.id)
                        }
                        className="h-4 w-4"
                      />

                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          {student.name}
                        </span>

                        {student.email && (
                          <span className="block break-all text-xs text-neutral-500">
                            {student.email}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
            >
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p
              aria-live="polite"
              className="text-sm text-neutral-600 dark:text-neutral-400"
            >
              {selectedIds.length} selected
            </p>

            <button
              type="button"
              disabled={
                pending ||
                selectedIds.length === 0 ||
                selectedIds.length >
                  selectionLimit
              }
              onClick={handleAssignment}
              className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
            >
              {pending
                ? "Confirming..."
                : "Confirm selected students"}
            </button>
          </div>
        </fieldset>
      )}
    </section>
  );
}
