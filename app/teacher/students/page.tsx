import { Suspense } from "react";
import Link from "next/link";

import { getStudents } from "@/lib/students/student-management";
import { StudentsTable } from "./students-table";

type StudentsPageProps = {
  searchParams: Promise<{
    status?: string | string[];
  }>;
};

type StudentStatusFilter =
  | "ALL"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

function parseStatusFilter(
  value: string | string[] | undefined,
): StudentStatusFilter {
  if (
    value === "ACTIVE" ||
    value === "INACTIVE" ||
    value === "ARCHIVED"
  ) {
    return value;
  }

  return "ALL";
}

async function StudentsContent({
  searchParams,
}: StudentsPageProps) {
  const params = await searchParams;

  const initialStatus = parseStatusFilter(
    params.status,
  );

  const students = await getStudents();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold">
            My Students
          </h1>

          <p className="text-sm text-neutral-500">
            Manage your student profiles and academic records.
          </p>
        </div>

        <Link
          href="/teacher/students/create"
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
        >
          + Register student
        </Link>
      </header>

      <StudentsTable
        key={initialStatus}
        students={students}
        initialStatus={initialStatus}
      />
    </div>
  );
}

export default function StudentsPage({
  searchParams,
}: StudentsPageProps) {
  return (
    <Suspense fallback={<p>Loading students...</p>}>
      <StudentsContent
        searchParams={searchParams}
      />
    </Suspense>
  );
}