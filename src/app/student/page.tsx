import { Suspense } from "react";
import { getStudentDashboard } from "@/lib/students/student-dashboard";
import { StudentDashboardGrid } from "./components/dashboard/student-dashboard-grid";

async function StudentOverview() {
  const data = await getStudentDashboard();

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <header className="space-y-0.5">
        <h1 className="break-words text-2xl leading-tight font-bold tracking-tight text-brand-deep-navy sm:text-[32px] dark:text-neutral-100">
          {/[!?]$/.test(data.greeting) ? data.greeting : data.greeting + "!"}
        </h1>
        <p className="text-sm leading-5 text-brand-muted dark:text-neutral-400">
          Every conversation takes you a little further.
        </p>
      </header>
      <StudentDashboardGrid data={data} />
    </div>
  );
}

export default function StudentOverviewPage() {
  return (
    <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading overview...</p>}>
      <StudentOverview />
    </Suspense>
  );
}
