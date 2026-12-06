
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { StudentForm } from "../student-form";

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

          <p className="mt-4 text-sm text-neutral-500">
            {student.userId
              ? "Platform account linked."
              : "No platform account has been configured."}
          </p>

          <p className="mt-2 text-xs text-neutral-500">
            Account invitation and activation will be
            available in a future increment.
          </p>
        </section>
      </div>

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
    <Suspense fallback={<p>Loading student profile...</p>}>
      <StudentProfileContent params={params} />
    </Suspense>
  );
}
