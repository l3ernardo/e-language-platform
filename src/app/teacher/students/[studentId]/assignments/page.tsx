import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { listStudentAssignments } from "@/lib/assignments/list-student-assignments";
import { StudentAssignmentSummary } from "../../components/student-assignment-summary";
import { StudentAssignmentList } from "../../components/student-assignment-list";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

export default function StudentAssignmentsPage(props: PageProps) {
  return (
    <Suspense fallback={<p role="status" aria-busy="true">Loading assignments...</p>}>
      <StudentAssignmentsPageContent {...props} />
    </Suspense>
  );
}

async function StudentAssignmentsPageContent({
  params,
}: PageProps) {
  const { studentId } =
    await params;
  const student =
    await getStudent(studentId);

  if (!student) {
    notFound();
  }

  const result =
    await listStudentAssignments({
      studentId,
    });

  return (
    <div className="space-y-6">
      <Link
        href={`/teacher/students/${encodeURIComponent(studentId)}`}
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to student
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">
            Learning Assignments
          </h1>
          <p className="text-sm text-neutral-500">
            {student.name}
          </p>
        </div>
        {student.status === "ACTIVE" ? (
          <Link
            href={`/teacher/students/${encodeURIComponent(studentId)}/assignments/new`}
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white dark:bg-white dark:text-neutral-900"
          >
            Assign Capsule
          </Link>
        ) : (
          <span className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-700">
            Restore active status to assign
          </span>
        )}
      </header>

      {!result.success ? (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
          {result.message}
        </p>
      ) : (
        <>
          <StudentAssignmentSummary
            assignments={result.data}
          />
          <StudentAssignmentList
            studentId={studentId}
            assignments={result.data}
          />
        </>
      )}
    </div>
  );
}
