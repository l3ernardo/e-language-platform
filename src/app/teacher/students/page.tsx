import { Suspense } from "react";
import Link from "next/link";

import { getStudentDirectory } from "@/lib/students/student-directory";
import { StudentsTable } from "./students-table";

async function StudentsContent() {
  const students = await getStudentDirectory();

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            My Students
          </h1>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Manage your students and monitor their learning journey.
          </p>
        </div>
        <Link
          href="/teacher/students/create"
          className="inline-flex min-h-10 items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-xs font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          + Register student
        </Link>
      </header>

      <StudentsTable students={students} />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          aria-busy="true"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading students...
        </p>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}
