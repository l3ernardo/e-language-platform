import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { listAssignableCapsules } from "@/lib/assignments/list-assignable-capsules";
import { AssignCapsuleForm } from "@/app/teacher/students/components/assign-capsule-form";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

export default function NewAssignmentPage(props: PageProps) {
  return (
    <Suspense fallback={<p role="status" aria-busy="true">Loading assignment form...</p>}>
      <NewAssignmentPageContent {...props} />
    </Suspense>
  );
}

async function NewAssignmentPageContent({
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
    await listAssignableCapsules();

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
          Assign Building Block
        </h1>
        <p className="text-sm text-neutral-500">
          Student: {student.name}
        </p>
      </header>

      <AssignCapsuleForm
        studentId={student.id}
        studentName={student.name}
        studentStatus={student.status}
        needsPlatformActivation={
          student.userId === null ||
          (
            student.user?.role ===
              "STUDENT" &&
            student.user.accounts.length ===
              0
          )
        }
        capsules={result.data}
      />
    </div>
  );
}
