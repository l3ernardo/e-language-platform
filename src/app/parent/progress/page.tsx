import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

export default async function ParentProgressPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;
  const evidence = student.feedback[0];

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-brand-deep-navy dark:text-neutral-100">Progress</h1>
        <p className="text-sm text-brand-muted dark:text-neutral-400">A qualitative view of {student.name}&apos;s learning journey, based on information shared by the teacher.</p>
      </header>
      <ParentLearnerSelector learners={learners} student={student} action="/parent/progress" />

      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Learning profile</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Language</dt><dd className="mt-1 text-sm font-medium">{student.learningLanguage || "Not set"}</dd></div>
          <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Current level</dt><dd className="mt-1 text-sm font-medium">{student.proficiencyLevel || "Not set"}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-brand-muted dark:text-neutral-400">Learning goals</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{student.learningGoals || "No learning goals have been shared yet."}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-brand-muted dark:text-neutral-400">Current focus</dt><dd className="mt-1 whitespace-pre-wrap text-sm">{student.currentFocus || "No current focus has been shared yet."}</dd></div>
          <div><dt className="text-xs text-brand-muted dark:text-neutral-400">Teacher</dt><dd className="mt-1 text-sm font-medium">{student.teacherName || "Not assigned"}</dd></div>
        </dl>
      </section>
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold">Learning Outcomes</h2>
        <p className="mt-2 text-sm text-brand-muted dark:text-neutral-400">Teacher-validated learning outcomes are not available yet.</p>
      </section>
      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="font-semibold text-brand-deep-navy dark:text-neutral-100">Latest learning evidence</h2>
        {evidence ? <div className="mt-3 space-y-2">
          <p className="text-sm font-medium">{evidence.lessonTitle} · {evidence.lessonDate.toLocaleDateString()}</p>
          {evidence.strengths ? <p className="text-sm"><span className="font-medium">Strengths: </span>{evidence.strengths}</p> : null}
          {evidence.areasForImprovement ? <p className="text-sm"><span className="font-medium">Areas to develop: </span>{evidence.areasForImprovement}</p> : null}
          {evidence.nextSteps ? <p className="text-sm"><span className="font-medium">Next steps: </span>{evidence.nextSteps}</p> : null}
        </div> : <p className="mt-3 text-sm text-brand-muted dark:text-neutral-400">Published learning evidence will appear here when available.</p>}
        
      </section>
      <section className="rounded-xl border border-brand-violet/20 bg-brand-violet/10 p-5 dark:bg-brand-violet/20">
        <h2 className="font-semibold">Learning reports</h2>
        <p className="mt-2 text-sm">No published learning reports yet.</p>
      </section>
    </div>
  );
}
