import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { FamilyPage, FamilySection, FamilyEmpty, FamilyLink, familyCard, familyFocus, familyMuted } from "../family-page-ui";

type PageProps = { searchParams: Promise<{ student?: string }> };
const action = "/parent/progress";

export default async function ParentProgressPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  if (!student) return <FamilyPage title="Progress" learner={null} learners={learners} action={action} />;
  const evidence = student.feedback[0];
  const query = "?student=" + encodeURIComponent(student.id);

  return (
    <FamilyPage title="Progress" description="Follow the learning goals, current focus and progress shared by the teacher." learner={student} learners={learners} action={action}>
      <FamilySection title="Learning profile">
        <dl className="grid gap-3 sm:grid-cols-3">
          {[
            ["Learning language", student.learningLanguage || "Not set"],
            ["Current level", student.proficiencyLevel || "Not set"],
            ["Teacher", student.teacherName || "Not assigned"],
          ].map(([label, value]) => <div key={label} className={familyCard}><dt className={familyMuted}>{label}</dt><dd className="mt-1 break-words text-base font-bold">{value}</dd></div>)}
        </dl>
        <div className={familyCard}>
          <h3 className="text-sm font-bold">Learning goals</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#646173] dark:text-neutral-300">{student.learningGoals || "No learning goals have been shared yet."}</p>
        </div>
        <div className={familyFocus}>
          <h3 className="text-sm font-bold">Current Focus / Learning GPS</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{student.currentFocus || "No current focus has been shared yet."}</p>
        </div>
      </FamilySection>

      <FamilySection title="Latest learning evidence">
        {evidence ? (
          <article className={familyCard + " space-y-3"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h3 className="text-sm font-bold">{evidence.lessonTitle}</h3><p className={familyMuted}>Published / {evidence.lessonDate.toLocaleDateString()}</p></div>
              <FamilyLink href={"/parent/feedback" + query}>View feedback</FamilyLink>
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              {([
                ["Strengths", evidence.strengths],
                ["Areas to develop", evidence.areasForImprovement],
                ["Next steps", evidence.nextSteps],
              ] as const).filter(([, value]) => Boolean(value)).map(([label, value]) => (
                <div key={label} className="rounded-lg bg-[#f7f7f9] p-3 dark:bg-neutral-800">
                  <dt className="text-sm font-bold">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-[#646173] dark:text-neutral-300">{value}</dd>
                </div>
              ))}
            </dl>
          </article>
        ) : <FamilyEmpty title="No published learning evidence yet" description="Teacher-reviewed feedback will appear here when available." />}
        <p className={familyMuted}>Progress is based on teacher-reviewed evidence, not a calculated proficiency percentage.</p>
      </FamilySection>
    </FamilyPage>
  );
}
