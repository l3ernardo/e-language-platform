
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { StudentForm } from "../student-form";

import { ProvisionAccountButton } from "../provision-account-button";

import { StudentInvitationButton } from "../student-invitation-button";
import { listStudentAssignments } from "@/lib/assignments/assignment-query-service";
import { StudentAssignmentSummary } from "../components/student-assignment-summary";
import { StudentAssignmentList } from "../components/student-assignment-list";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

async function StudentProfileContent({
  params,
}: PageProps) {
  const { studentId } = await params;

  const student = await getStudent(studentId);

  if (!student) {
    notFound();
  }

  const assignmentResult =
    await listStudentAssignments({
      studentId,
    });

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/students"
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to students
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">
          {student.name}
        </h1>

        <p className="text-sm text-neutral-500">
          Student academic profile
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 className="text-sm font-medium">
            Academic record
          </h2>

          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-neutral-500">
                Academic status
              </dt>

              <dd className="font-medium">
                {student.status}
              </dd>
            </div>

            <div>
              <dt className="text-neutral-500">
                Registered
              </dt>

              <dd>
                {new Date(
                  student.createdAt,
                ).toLocaleDateString("en-GB", {
                  timeZone: "UTC",
                })}
              </dd>
            </div>
          </dl>
        </section>



<section className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
  <h2 className="text-sm font-medium">
    Platform account
  </h2>

  {!student.userId ? (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-neutral-500">
        No platform account has been configured.
      </p>

      {student.status !== "ACTIVE" ? (
        <p className="text-xs text-neutral-500">
          Only active students can receive a platform account.
        </p>
      ) : !student.email ? (
        <p className="text-xs text-amber-600">
          Add and save a valid email address first.
        </p>
      ) : (
        <ProvisionAccountButton
          studentId={student.id}
        />
      )}
    </div>
  ) : !student.user ||
      student.user.role !== "STUDENT" ? (
    <p className="mt-4 text-sm text-red-600">
      Invalid account relationship. Contact an administrator.
    </p>
  ) : student.user.banned ? (
    <p className="mt-4 text-sm font-medium text-red-600">
      Account suspended
    </p>
  ) : student.user.accounts.length > 0 ? (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-medium text-green-600 dark:text-green-400">
        Account activated
      </p>

      <p className="text-xs text-neutral-500">
        The student has configured their login credentials.
      </p>
    </div>
  ) : (
    <div className="mt-4 space-y-3">
      <p className="text-sm font-medium text-amber-600">
        Pending activation
      </p>

      {student.status === "ACTIVE" ? (
        <StudentInvitationButton
          studentId={student.id}
        />
      ) : (
        <p className="text-xs text-neutral-500">
          Restore active academic status before
          generating an invitation.
        </p>
      )}
    </div>
  )}
</section>


      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              Learning Assignments
            </h2>
            <p className="text-sm text-neutral-500">
              Assignments use exact published capsule versions and preserve historical progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/teacher/students/${encodeURIComponent(student.id)}/assignments`}
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              View all assignments
            </Link>
            {student.status === "ACTIVE" ? (
              <Link
                href={`/teacher/students/${encodeURIComponent(student.id)}/assignments/new`}
                className="inline-flex min-h-10 items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
              >
                Assign Capsule
              </Link>
            ) : (
              <span className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-700">
                Restore active status to assign
              </span>
            )}
          </div>
        </div>

        {assignmentResult.success ? (
          <>
            <StudentAssignmentSummary
              assignments={assignmentResult.data}
            />
            <StudentAssignmentList
              studentId={student.id}
              assignments={assignmentResult.data}
            />
          </>
        ) : (
          <p
            role="alert"
            className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            Unable to load assignment history:{" "}
            {assignmentResult.message}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Personal information
        </h2>

        <StudentForm
          key={`${student.id}:${student.updatedAt.getTime()}`}
          student={student}
        />
      </section>
    </div>
  );
}

export default function StudentProfilePage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <p role="status" aria-busy="true">
          Loading student profile...
        </p>
      }
    >
      <StudentProfileContent params={params} />
    </Suspense>
  );
}
