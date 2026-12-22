import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { FamilyPage, FamilySection, FamilyEmpty, FamilyLink, FamilyStatus, familyCard, familyMuted } from "../family-page-ui";

type PageProps = { searchParams: Promise<{ student?: string; all?: string; feedbackId?: string }> };
const action = "/parent/feedback";
const fields = [
  ["strengths", "Strengths"],
  ["areasForImprovement", "Areas for improvement"],
  ["pronunciationNotes", "Pronunciation"],
  ["observations", "Teacher observations"],
  ["nextSteps", "Next steps"],
] as const;

export default async function ParentFeedbackPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  if (!student) return <FamilyPage title="Feedback & Reports" learner={null} learners={learners} action={action} />;
  const expanded = params.all === "1";
  const visible = expanded ? student.feedback : student.feedback.slice(0, 4);
  const query = "?student=" + encodeURIComponent(student.id);

  return (
    <FamilyPage title="Feedback & Reports" description="Read the feedback and learning documents published by the teacher." learner={student} learners={learners} action={action}>
      <FamilySection title="Class feedback">
        {visible.length === 0 ? <FamilyEmpty title="No published class feedback yet" description="Teacher-reviewed feedback will appear here when available." /> : (
          <div className="space-y-3">
            {visible.map((item, index) => (
              <details key={item.id} id={"feedback-" + item.id} open={params.feedbackId ? item.id === params.feedbackId : index === 0} className={familyCard + " group"}>
                <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-brand-violet">
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-bold">{item.lessonTitle}</span>
                    <span className={"mt-1 block " + familyMuted}>{item.lessonDate.toLocaleDateString()}</span>
                  </span>
                  <FamilyStatus>Published</FamilyStatus>
                  <span className="text-xs font-bold text-[#644797] dark:text-[#e5d7ff]"><span className="group-open:hidden">View feedback ›</span><span className="hidden group-open:inline">Hide feedback</span></span>
                </summary>
                <dl className="mt-4 grid gap-4 border-t border-[#e5e3e8] pt-4 dark:border-neutral-800 sm:grid-cols-2">
                  {fields.map(([key, label]) => {
                    const value = item[key];
                    return value ? <div key={key} className={key === "observations" || key === "nextSteps" ? "sm:col-span-2" : ""}><dt className="text-xs font-bold text-[#644797] dark:text-[#e5d7ff]">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{value}</dd></div> : null;
                  })}
                </dl>
              </details>
            ))}
          </div>
        )}
        {student.feedback.length > 4 ? <div className="flex justify-center"><FamilyLink href={action + query + (expanded ? "" : "&all=1")}>{expanded ? "Show less" : "View more feedback"}</FamilyLink></div> : null}
      </FamilySection>
      <FamilySection id="learning-documents" title="Learning documents">
        <div className="grid gap-3 sm:grid-cols-2">
          {["Learning Snapshot", "Progress Review", "Learning Report", "Learning Year in Review"].map(name => (
            <article key={name} className={familyCard + " flex flex-wrap items-center justify-between gap-2"}>
              <div className="min-w-0"><h3 className="text-sm font-bold">{name}</h3><p className={"mt-1 " + familyMuted}>No published document available yet.</p></div>
            </article>
          ))}
        </div>
      </FamilySection>
    </FamilyPage>
  );
}
