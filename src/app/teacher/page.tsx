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
    <div className="@container min-w-0 space-y-4 sm:space-y-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <DashboardGreeting
          name={user.name}
          timeZone={timeZone}
          isTeacher={isTeacher}
        />
        {isTeacher && <QuickAdd canScheduleClass={Boolean(timeZone)} />}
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

          <div className="grid min-w-0 items-stretch gap-3.5 @min-[54rem]:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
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
          className="space-y-3 border-t border-brand-border pt-8 dark:border-neutral-800"
        >
          <h2
            id="getting-started-heading"
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
          >
            Getting started
          </h2>

          <p className="max-w-3xl leading-7 text-brand-muted dark:text-neutral-300">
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
