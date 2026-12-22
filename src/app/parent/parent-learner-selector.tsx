type LearnerOption = { id: string; name: string };
type SelectedLearner = LearnerOption & {
  learningLanguage: string | null;
  proficiencyLevel: string | null;
  teacherName?: string | null;
};

export function ParentLearnerSelector({
  learners, student, action,
}: {
  learners: LearnerOption[];
  student: SelectedLearner;
  action: string;
}) {
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const description = [student.learningLanguage, student.proficiencyLevel, student.teacherName ? "Teacher: " + student.teacherName : null].filter(Boolean).join(" · ");
  return (
    <section aria-label="Selected learner" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-violet/10 text-sm font-semibold text-brand-deep-navy dark:bg-brand-violet/25 dark:text-white">{initials}</span>
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold">{student.name}</p>
          {description && <p className="mt-0.5 break-words text-xs leading-5 text-brand-muted dark:text-neutral-400">{description}</p>}
        </div>
      </div>
      {learners.length > 1 && (
        <form action={action} className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
          <label className="min-w-0 flex-1 space-y-1">
            <span className="block text-xs font-medium text-brand-muted dark:text-neutral-400">Switch learner</span>
            <select key={student.id} name="student" defaultValue={student.id} className="min-h-10 w-full max-w-56 rounded-md border border-brand-control-border bg-white px-3 text-sm focus-visible:outline-2 focus-visible:outline-brand-violet dark:border-neutral-600 dark:bg-neutral-950">
              {learners.map(learner => <option key={learner.id} value={learner.id}>{learner.name}</option>)}
            </select>
          </label>
          <button type="submit" className="min-h-10 rounded-md bg-brand-deep-navy px-3 py-2 text-sm font-medium text-white hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet">View learner</button>
        </form>
      )}
    </section>
  );
}
