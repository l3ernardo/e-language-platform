type LearnerOption = { id: string; name: string };

export function ParentLearnerSelector({
  learners, selectedStudentId, action,
}: {
  learners: LearnerOption[];
  selectedStudentId: string;
  action: string;
}) {
  if (learners.length <= 1) return null;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none rounded-md px-2 py-2 text-sm font-bold text-[#644797] focus-visible:outline-2 focus-visible:outline-brand-violet dark:text-[#e5d7ff]">Switch learner <span aria-hidden="true">›</span></summary>
      <form action={action} className="mt-2 flex flex-wrap items-end gap-2">
        <label className="min-w-36 flex-1 space-y-1">
          <span className="block text-xs text-brand-muted dark:text-neutral-400">Select learner</span>
          <select name="student" defaultValue={selectedStudentId} className="min-h-10 w-full rounded-md border border-brand-border bg-white px-2 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100">
            {learners.map(learner => <option key={learner.id} value={learner.id}>{learner.name}</option>)}
          </select>
        </label>
        <button type="submit" className="min-h-10 rounded-md bg-[#644797] px-3 py-2 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-brand-violet">View learner</button>
      </form>
    </details>
  );
}
