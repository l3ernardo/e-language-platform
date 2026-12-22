import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { getTeacherAssignment } from "@/lib/assignments/get-teacher-assignment";
import { AssignmentDetails } from "@/app/teacher/students/components/assignment-details";

type PageProps = {
  params: Promise<{
    studentId: string;
    assignmentId: string;
  }>;
};

export default function AssignmentDetailsPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          aria-busy="true"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading assignment details...
        </p>
      }
    >
      <AssignmentDetailsPageContent {...props} />
    </Suspense>
  );
}

async function AssignmentDetailsPageContent({
  params,
}: PageProps) {
  const {
    studentId,
    assignmentId,
  } = await params;

  const student =
    await getStudent(studentId);

  if (!student) {
    notFound();
  }

  const result =
    await getTeacherAssignment({
      assignmentId,
    });

  if (!result.success) {
    return (
      <div className="space-y-4">
        <Link
          href={`/teacher/students/${encodeURIComponent(studentId)}/assignments`}
          className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        >
          ← Back to assignments
        </Link>
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {result.message}
        </p>
      </div>
    );
  }

  if (
    result.data.studentId !==
    studentId
  ) {
    notFound();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href={`/teacher/students/${encodeURIComponent(studentId)}/assignments`}
        className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
      >
        ← Back to assignments
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">
          Assignment details
        </h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          {student.name}
        </p>
      </header>

      <AssignmentDetails
        studentId={studentId}
        assignment={result.data}
      />
    </div>
  );
}
