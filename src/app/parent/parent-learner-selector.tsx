import Link from "next/link";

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
    <form action={action} className="flex flex-wrap items-end gap-3 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <label className="min-w-48 flex-1 space-y-1">
        <span className="block text-xs font-medium text-brand-muted dark:text-neutral-400">Select learner</span>
        <select name="student" defaultValue={selectedStudentId} className="min-h-10 w-full rounded-md border border-brand-border bg-white px-3 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100">
          {learners.map((learner) => <option key={learner.id} value={learner.id}>{learner.name}</option>)}
        </select>
      </label>
      <button type="submit" className="min-h-10 rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet">View learner</button>
    </form>
  );
}

export function ParentSectionLinks({
  selectedStudentId, current,
}: {
  selectedStudentId: string;
  current: string;
}) {
  const links = [
    ["Overview", "/parent"],
    ["Progress", "/parent/progress"],
    ["Attendance", "/parent/attendance"],
    ["Feedback & Reports", "/parent/feedback"],
    ["Learning at Home", "/parent/learning-at-home"],
    ["Family Meetings", "/parent/meetings"],
    ["Family Updates", "/parent/updates"],
  ] as const;
  return (
    <nav aria-label="Family Portal sections" className="flex flex-wrap gap-2">
      {links.map(([label, href]) => {
        const url = selectedStudentId ? href + "?student=" + encodeURIComponent(selectedStudentId) : href;
        const active = current === href;
        return (
          <Link key={href} href={url} aria-current={active ? "page" : undefined} className={"inline-flex min-h-9 items-center rounded-full border px-3 py-1.5 text-xs font-medium transition-colors " + (active ? "border-brand-deep-navy bg-brand-deep-navy text-white" : "border-brand-border bg-white text-brand-deep-navy hover:bg-brand-surface dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800")}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
