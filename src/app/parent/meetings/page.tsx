import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

export default async function ParentMeetingsPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">Family Meetings</h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Meetings between {student.name}&apos;s guardian and teacher.</p>
      </header>
      <ParentLearnerSelector learners={learners} student={student} action="/parent/meetings" />

      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Upcoming meetings</h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-300">Meeting scheduling is not available yet.</p>
        <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">Family meetings are separate from live learning sessions.</p>
      </section>
    </div>
  );
}
