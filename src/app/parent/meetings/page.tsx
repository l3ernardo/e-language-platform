import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "../parent-learner-selector";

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
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal · Follow & Support</p>
        <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">Family Meetings</h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Meetings between {student.name}&apos;s guardian and teacher.</p>
      </header>
      <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent/meetings" />
      <ParentSectionLinks selectedStudentId={student.id} current="/parent/meetings" />
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Meeting requests</h3>
        <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-300">Family meeting scheduling is not connected yet. The current booking model represents live learning sessions only, so this portal will not use it to create a family meeting or affect lesson attendance and academic records.</p>
        <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">Meeting requests will be enabled after a separate guardian–teacher meeting workflow and confirmation lifecycle are implemented.</p>
      </section>
    </div>
  );
}
