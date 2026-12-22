import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { FamilyPage, FamilySection, FamilyEmpty, FamilyLink, FamilyStatus, familyCard, familyMuted } from "../family-page-ui";

type PageProps = { searchParams: Promise<{ student?: string }> };
const action = "/parent/updates";

export default async function ParentUpdatesPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  if (!student) return <FamilyPage title="Family Updates" learner={null} learners={learners} action={action} />;
  const query = "?student=" + encodeURIComponent(student.id);
  const upcoming = student.upcomingClass && student.upcomingClass.startsAt >= new Date() ? student.upcomingClass : null;
  const feedback = [...student.feedback].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  return (
    <FamilyPage title="Family Updates" description="Stay up to date with published feedback and upcoming classes." learner={student} learners={learners} action={action}>
      <FamilySection title="Upcoming">
        {upcoming ? (
          <article className={familyCard + " flex flex-wrap items-center justify-between gap-3"}>
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <UpdateIcon kind="class" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold">Upcoming live class</h3>
                <p className={"mt-1 break-words " + familyMuted}>{upcoming.title}</p>
                <time dateTime={upcoming.startsAt.toISOString()} className={familyMuted}>{upcoming.startsAt.toLocaleString()}</time>
              </div>
            </div>
            <FamilyStatus confirmed>Confirmed</FamilyStatus>
            <FamilyLink href={"/parent/attendance" + query}>View class</FamilyLink>
          </article>
        ) : <FamilyEmpty title="No upcoming class updates" description="Confirmed upcoming classes will appear here." />}
      </FamilySection>

      <FamilySection title="Recent updates">
        {feedback.length === 0 ? <FamilyEmpty title="You’re all caught up" description="New published feedback will appear here when available." /> : (
          <ol className="space-y-3">
            {feedback.map(item => (
              <li key={item.id} className={familyCard + " flex flex-wrap items-center justify-between gap-3"}>
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <UpdateIcon kind="feedback" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold">Class feedback available</h3>
                    <p className={"mt-1 break-words " + familyMuted}>{item.lessonTitle} / {item.lessonDate.toLocaleDateString()}</p>
                    <time dateTime={item.updatedAt.toISOString()} className={familyMuted}>Updated {item.updatedAt.toLocaleDateString()}</time>
                  </div>
                </div>
                <FamilyLink href={"/parent/feedback" + query + "&all=1&feedbackId=" + encodeURIComponent(item.id) + "#feedback-" + encodeURIComponent(item.id)}>View feedback</FamilyLink>
              </li>
            ))}
          </ol>
        )}
      </FamilySection>
    </FamilyPage>
  );
}

function UpdateIcon({ kind }: { kind: "class" | "feedback" }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#eae5f5] text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]">
      <svg aria-hidden="true" focusable="false" className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        <path d={kind === "class" ? "M3 5h18v16H3z M3 10h18 M7 3v4 M17 3v4" : "M3 4h18v13H9l-6 4z"} />
      </svg>
    </span>
  );
}
