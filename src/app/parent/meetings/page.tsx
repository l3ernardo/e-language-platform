import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { FamilyPage, FamilySection, FamilyEmpty, familyFocus } from "../family-page-ui";

type PageProps = { searchParams: Promise<{ student?: string }> };
const action = "/parent/meetings";

export default async function ParentMeetingsPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  if (!student) return <FamilyPage title="Family Meetings" learner={null} learners={learners} action={action} />;

  return (
    <FamilyPage title="Family Meetings" description="Connect with the teacher about your learner’s learning journey." learner={student} learners={learners} action={action}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FamilySection title="Upcoming meetings">
          <FamilyEmpty title="Meeting schedule unavailable" description="Family meeting scheduling is not connected yet." />
        </FamilySection>
        <FamilySection title="Meeting requests">
          <FamilyEmpty title="Requests unavailable" description="Contact your teacher directly if you need to arrange a meeting." />
        </FamilySection>
      </div>
      <FamilySection title="Meeting history">
        <FamilyEmpty title="Meeting records unavailable" description="Meeting history will appear when the family meeting feature is available." />
      </FamilySection>
      <div className={familyFocus}>
        <h2 className="text-sm font-bold">Family meetings are separate from live classes</h2>
        <p className="mt-1 text-sm leading-6">A guardian–teacher meeting does not count as a lesson or affect academic attendance.</p>
      </div>
    </FamilyPage>
  );
}
