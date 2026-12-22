import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector } from "../parent-learner-selector";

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
        <h1 className="text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">Learning at Home</h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">Optional ideas for supporting {student.name}&apos;s learning beyond class.</p>
      </header>
      <ParentLearnerSelector learners={learners} student={student} action="/parent/learning-at-home" />

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
        <h2 className="font-semibold">Support learning naturally</h2>
        <p className="mt-1 text-sm leading-6">Encourage curiosity and confidence, without turning home into a classroom.</p>
      </section>
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Suggestions from your teacher / Learning GPS</h2>
        <p className="mt-2 text-sm leading-6 text-brand-muted dark:text-neutral-300">No teacher-approved suggestions are available yet.</p>
        <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">Suggestions are optional, not homework.</p>
      </section>
    </div>
  );
}
