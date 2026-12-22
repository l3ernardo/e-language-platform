import Link from "next/link";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { ParentLearnerSelector, ParentSectionLinks } from "../parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

type FamilyUpdate = {
  id: string;
  kind: "feedback" | "class";
  title: string;
  description: string;
  date: Date;
  href: string;
};

export default async function ParentUpdatesPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);

  if (!student) {
    return <p className="rounded-xl border border-brand-border bg-white p-5 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900">No student profiles are currently linked to your account.</p>;
  }

  const now = new Date();
  const studentQuery = "student=" + encodeURIComponent(student.id);
  const updates: FamilyUpdate[] = [
    ...student.feedback.map((feedback) => ({
      id: "feedback-" + feedback.id,
      kind: "feedback" as const,
      title: "New class feedback available",
      description: feedback.lessonTitle + " · " + feedback.lessonDate.toLocaleDateString(),
      date: feedback.updatedAt,
      href: "/parent/feedback?" + studentQuery,
    })),
    ...(student.upcomingClass && student.upcomingClass.startsAt >= now
      ? [{
          id: "class-" + student.upcomingClass.id,
          kind: "class" as const,
          title: "Upcoming live class",
          description: student.upcomingClass.title + " · " + student.upcomingClass.startsAt.toLocaleString(),
          date: student.upcomingClass.startsAt,
          href: "/parent?"+ studentQuery,
        }]
      : []),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-muted dark:text-neutral-400">Family Portal · Follow & Support</p>
        <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">Family Updates</h2>
        <p className="text-sm text-brand-muted dark:text-neutral-400">A concise view of relevant updates from the academic information already shared with you.</p>
      </header>

      <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent/updates" />
      <ParentSectionLinks selectedStudentId={student.id} current="/parent/updates" />

      <section className="space-y-3" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">Updates for {student.name}</h3>
          <span className="text-xs text-brand-muted dark:text-neutral-400">{updates.length} {updates.length === 1 ? "update" : "updates"}</span>
        </div>
        {updates.length === 0 ? (
          <div className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="font-medium text-brand-deep-navy dark:text-neutral-100">You&apos;re all caught up.</p>
            <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">New published feedback and confirmed upcoming classes will appear here when available.</p>
          </div>
        ) : (
          <ol className="space-y-3">
            {updates.map((update) => (
              <li key={update.id} className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-brand-deep-navy dark:text-neutral-100">{update.title}</p>
                    <p className="mt-1 text-sm text-brand-muted dark:text-neutral-300">{update.description}</p>
                  </div>
                  <time dateTime={update.date.toISOString()} className="shrink-0 text-xs text-brand-muted dark:text-neutral-400">{update.date.toLocaleDateString()}</time>
                </div>
                <Link href={update.href} className="mt-3 inline-flex text-sm font-semibold text-brand-deep-navy underline underline-offset-4 dark:text-neutral-100">
                  {update.kind === "feedback" ? "Read published feedback" : "View class details"}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>

      <p className="border-t border-brand-border pt-5 text-xs text-brand-muted dark:border-neutral-800 dark:text-neutral-400">Updates are composed from records you are already authorized to view. This page does not create duplicate academic records or expose unpublished information.</p>
    </div>
  );
}
