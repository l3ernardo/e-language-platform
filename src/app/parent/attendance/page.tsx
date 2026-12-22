import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector } from "../parent-learner-selector";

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
        <h1 className="text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">Attendance</h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">View scheduled classes and attendance history.</p>
      </header>
      <ParentLearnerSelector learners={learners} student={student} action="/parent/attendance" />

      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Upcoming live class</h2>
        {student.upcomingClass ? <div className="mt-3"><p className="text-sm font-medium">{student.upcomingClass.title}</p><p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">{student.upcomingClass.startsAt.toLocaleString()}</p></div> : <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">No confirmed upcoming class is scheduled.</p>}
      </section>
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold">Attendance history</h2>
        <p className="mt-2 text-sm text-brand-muted dark:text-neutral-400">Attendance records are not available yet.</p>
      </section>
      <section className="rounded-xl bg-brand-violet/10 p-5 dark:bg-brand-violet/20">
        <h2 className="font-semibold text-sm">Attendance and class accounting are separate</h2>
        <p className="mt-1 text-sm leading-6">Attendance and class-accounting decisions will appear here once academic records are available.</p>
      </section>
    </div>
  );
}
