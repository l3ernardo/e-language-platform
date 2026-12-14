import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { getTeacherAssignment } from "@/lib/assignments/assignment-query-service";
import { AssignmentDetails } from "@/app/teacher/students/components/assignment-details";

type PageProps = {
  params: Promise<{
    studentId: string;
    assignmentId: string;
  }>;
};

export default async function AssignmentDetailsPage({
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
          className="text-sm text-neutral-500 hover:underline"
        >
          ← Back to assignments
        </Link>
        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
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
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to assignments
      </Link>

      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">
          Assignment details
        </h1>
        <p className="text-sm text-neutral-500">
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
