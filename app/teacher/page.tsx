import { Suspense } from "react";

import { requireTeacherWorkspaceAccess } from "@/app/teacher/teacher-workspace-access";

export default function TeacherPage() {
  return (
    <Suspense fallback={<OverviewLoadingFallback />}>
      <AuthenticatedOverview />
    </Suspense>
  );
}

async function AuthenticatedOverview() {
  const user = await requireTeacherWorkspaceAccess();
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <section aria-labelledby="welcome-heading" className="space-y-3">
        <h2
          id="welcome-heading"
          className="text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {firstName ? `Welcome, ${firstName}!` : "Welcome!"}
        </h2>
        <p className="max-w-3xl text-base leading-7 text-neutral-700 dark:text-neutral-300">
          Your teaching workspace is a central place to organize your
          teaching activities and support learning beyond the live lesson.
        </p>
      </section>

      <section
        aria-labelledby="getting-started-heading"
        className="space-y-3 border-t border-neutral-200 pt-8 dark:border-neutral-800"
      >
        <h2
          id="getting-started-heading"
          className="text-lg font-semibold"
        >
          Getting started
        </h2>
        <p className="max-w-3xl leading-7 text-neutral-700 dark:text-neutral-300">
          The Overview is currently the available area of your workspace.
          Additional capabilities will be introduced as the platform develops.
        </p>
      </section>
    </div>
  );
}

function OverviewLoadingFallback() {
  return (
    <p
      aria-busy="true"
      className="text-sm text-neutral-600 dark:text-neutral-400"
      role="status"
    >
      Loading overview...
    </p>
  );
}