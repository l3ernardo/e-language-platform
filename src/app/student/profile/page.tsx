import { Suspense } from "react";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";

export default function StudentProfilePage() {
  return (
    <Suspense fallback={<p role="status">Loading your profile...</p>}>
      <StudentProfile />
    </Suspense>
  );
}

async function StudentProfile() {
  const { student } = await requireStudentWorkspaceAccess();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">My Profile</h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Your academic profile information.
        </p>
      </header>

      <section
        aria-labelledby="personal-information-heading"
        className="max-w-2xl rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <h3 id="personal-information-heading" className="font-semibold">
          Personal information
        </h3>
        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">Name</dt>
            <dd className="mt-1 font-medium">{student.name}</dd>
          </div>
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">Email</dt>
            <dd className="mt-1">{student.email || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">Phone</dt>
            <dd className="mt-1">{student.phone || "Not provided"}</dd>
          </div>
          <div>
            <dt className="text-neutral-500 dark:text-neutral-400">
              Academic status
            </dt>
            <dd className="mt-1">{student.status}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
