import { Suspense } from "react";
import Link from "next/link";

import { getStudentDirectory } from "@/lib/students/student-directory";
import { StudentsTable } from "./students-table";

async function StudentsContent() {
  const students = await getStudentDirectory();

  return (
    <div className="@container min-w-0 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
            My Students
          </h1>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Manage your students and monitor their learning journey.
          </p>
        </div>
        <Link
          href="/teacher/students/create"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white transition-colors hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
        >
          <span aria-hidden="true" className="text-xl leading-none">+</span> Register student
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
