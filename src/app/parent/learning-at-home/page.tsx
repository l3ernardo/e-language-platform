import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

export default async function ParentLearningAtHomePage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal · Follow & Support</p>
        <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">Learning at Home</h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Optional ideas for supporting {student.name}&apos;s learning beyond class.</p>
      </header>
      <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent/learning-at-home" />
      <ParentSectionLinks selectedStudentId={student.id} current="/parent/learning-at-home" />
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Teacher-recommended activities</h3>
        <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-300">There are no published, teacher-validated home learning suggestions available yet. When recommendations are connected to Learning GPS and approved by the teacher, they will appear here.</p>
        <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">These suggestions are intended to be optional encouragement, not compulsory homework or a replacement for teaching.</p>
      </section>
    </div>
  );
}
