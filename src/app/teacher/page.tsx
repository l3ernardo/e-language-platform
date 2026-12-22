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
    <div className="relative min-w-0 space-y-6 sm:space-y-8">
      <div className="min-w-0 sm:pr-40">
        <DashboardGreeting
          name={user.name}
          timeZone={timeZone}
          isTeacher={isTeacher}
        />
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

      {isTeacher && (
        <div className="sm:absolute sm:right-0 sm:top-0">
          <QuickAdd
            canScheduleClass={
              Boolean(timeZone)
            }
          />
        </div>
      )}
    </div>
  );
}