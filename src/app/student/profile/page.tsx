import { Suspense } from "react";

import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";

const statusLabels = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  ARCHIVED: "Archived",
} as const;

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  return (
    <div>
      <dt className="text-brand-muted dark:text-neutral-400">
        {label}
      </dt>
      <dd className="mt-1 whitespace-pre-wrap font-medium text-brand-deep-navy dark:text-neutral-100">
        {value?.trim() || "Not provided"}
      </dd>
    </div>
  );
}

export default function StudentProfilePage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading your profile...
        </p>
      }
    >
      <StudentProfile />
    </Suspense>
  );
}

async function StudentProfile() {
  const { student } = await requireStudentWorkspaceAccess();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          My Profile
        </h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Your personal information and learning profile.
        </p>
      </header>

      <section
        aria-labelledby="personal-information-heading"
        className="max-w-2xl rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="personal-information-heading"
          className="font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Personal information
        </h3>
        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <ProfileField label="Name" value={student.name} />
          <ProfileField label="Preferred name" value={student.preferredName} />
          <ProfileField label="Email" value={student.email} />
          <ProfileField label="Phone" value={student.phone} />
        </dl>
      </section>

      <section
        aria-labelledby="learning-profile-heading"
        className="max-w-2xl rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="learning-profile-heading"
          className="font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          Learning profile
        </h3>
        <dl className="mt-5 space-y-4 text-sm">
          <ProfileField label="Learning language" value={student.learningLanguage} />
          <ProfileField label="Current level" value={student.proficiencyLevel} />
          <ProfileField label="Learning goals" value={student.learningGoals} />
          <ProfileField label="Current focus" value={student.currentFocus} />
        </dl>
      </section>

      <section
        aria-labelledby="academic-status-heading"
        className="max-w-2xl rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <h3
          id="academic-status-heading"
          className="font-semibold text-brand-deep-navy dark:text-neutral-100"
        >
          academic status
        </h3>
        <p className="mt-3 text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
          {statusLabels[student.status]}
        </p>
        <p className="mt-1 text-xs text-brand-muted dark:text-neutral-400">
          Your status is managed by the school. Contact your teacher if you have questions or believe this information is incorrect.
        </p>
      </section>
    </div>
  );
}
