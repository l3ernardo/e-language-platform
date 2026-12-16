import { Suspense } from "react";

import { requireTeacherWorkspaceAccess } from "@/app/teacher/teacher-workspace-access";

import { DashboardGreeting } from "@/app/teacher/components/dashboard/dashboard-greeting";
import { DashboardIndicators } from "@/app/teacher/components/dashboard/dashboard-indicators";
import { PendingActions } from "@/app/teacher/components/dashboard/pending-actions";
import { TodaysClasses } from "@/app/teacher/components/dashboard/todays-classes";
import { WorkspaceShortcuts } from "@/app/teacher/components/dashboard/workspace-shortcuts";
import { QuickAdd } from "@/app/teacher/components/dashboard/quick-add";
import { DashboardSkeleton } from "@/app/teacher/components/dashboard/dashboard-skeleton";

import { getSchedulingSettings } from "@/lib/scheduling/availability-service";
import { getTeacherDashboardData } from "@/lib/dashboard/teacher-dashboard-query";
import { getTodaysClasses } from "@/lib/dashboard/todays-classes-query";

export default function TeacherPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AuthenticatedOverview />
    </Suspense>
  );
}

async function AuthenticatedOverview() {
  const user =
    await requireTeacherWorkspaceAccess();

  const isTeacher =
    user.role === "TEACHER";

  const [settings, dashboard] = isTeacher
    ? await Promise.all([
        getSchedulingSettings(),
        getTeacherDashboardData(),
      ])
    : [null, null];

  const timeZone =
    settings?.timeZone ?? null;

  const todaysClasses =
    isTeacher && timeZone
      ? await getTodaysClasses(timeZone)
      : [];

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <div className="relative isolate rounded-xl bg-brand-charcoal p-6 text-white sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-1/2 rounded-r-xl opacity-25 [mask-image:linear-gradient(to_right,transparent,black)]" style={{ backgroundImage: "radial-gradient(circle, #ffffff 1px, transparent 1px)", backgroundSize: "10px 10px" }} />
        <div className="flex flex-col items-start gap-5">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-accent"><span aria-hidden="true" className="size-2 rounded-full bg-brand-accent" />Your teaching workspace</p>
        <div className="min-w-0 flex-1">
          <DashboardGreeting
            name={user.name}
            timeZone={timeZone}
            isTeacher={isTeacher}
          />
        </div>

        {isTeacher && (
          <QuickAdd
            canScheduleClass={
              Boolean(timeZone)
            }
          />
        )}
        </div>
      </div>

      {dashboard ? (
        <>
          <DashboardIndicators
            activeStudents={
              dashboard.activeStudents
            }
            pendingActionsCount={
              dashboard.pendingActionsCount
            }
          />

          <div className="grid min-w-0 items-start gap-5 xl:grid-cols-2">
            <TodaysClasses
              classes={todaysClasses}
              timeZone={timeZone}
            />

            <PendingActions
              actions={
                dashboard.pendingActions
              }
              timeZone={timeZone}
            />
          </div>

          <WorkspaceShortcuts />
        </>
      ) : (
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
            Your teaching workspace is a
            central place to organize your
            teaching activities and support
            learning beyond the live lesson.
          </p>
        </section>
      )}
    </div>
  );
}