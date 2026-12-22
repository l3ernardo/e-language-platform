import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

export default async function ParentAttendancePage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal</p>
        <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">Attendance & classes</h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Scheduled learning sessions for {student.name}.</p>
      </header>
      <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent/attendance" />
      <ParentSectionLinks selectedStudentId={student.id} current="/parent/attendance" />
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Upcoming live class</h3>
        {student.upcomingClass ? <div className="mt-3"><p className="text-sm font-medium">{student.upcomingClass.title}</p><p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">{student.upcomingClass.startsAt.toLocaleString()}</p></div> : <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">No confirmed upcoming class is scheduled.</p>}
      </section>
      <section className="rounded-xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
        <h3 className="font-semibold text-amber-950 dark:text-amber-200">Attendance history is not yet recorded</h3>
        <p className="mt-2 text-sm leading-6 text-amber-900 dark:text-amber-100">The current booking model records requested, confirmed, declined and cancelled bookings, but does not record whether a learner attended or was absent. To avoid showing an inaccurate attendance rate, this page does not infer attendance from a confirmed booking or a completed lesson.</p>
        <p className="mt-2 text-sm leading-6 text-amber-900 dark:text-amber-100">A consistent attendance record needs an explicit per-learner attendance status before attendance totals, absences or percentages can be displayed.</p>
      </section>
    </div>
  );
}
