import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "../parent-data";
import { FamilyPage, FamilySection, FamilyEmpty, FamilyStatus, familyCard, familyMuted } from "../family-page-ui";

type PageProps = { searchParams: Promise<{ student?: string }> };
const action = "/parent/attendance";

export default async function ParentAttendancePage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  if (!student) return <FamilyPage title="Attendance" learner={null} learners={learners} action={action} />;

  return (
    <FamilyPage title="Attendance" description="Follow scheduled classes and attendance records." learner={student} learners={learners} action={action}>
      <FamilySection title="Attendance overview">
        <dl className="grid gap-3 sm:grid-cols-2">
          {([
            ["Classes attended", "Attendance not yet recorded", true],
            ["Excused absence", "Absences not yet recorded", false],
          ] as const).map(([label, note, positive]) => (
            <div key={String(label)} className={familyCard}>
              <dt className={familyMuted}>{label}</dt>
              <dd className={"my-1 text-3xl font-bold tabular-nums " + (positive ? "text-[#26735d] dark:text-emerald-300" : "")}><span aria-label="Not yet recorded">—</span></dd>
              <dd className={familyMuted}>{note}</dd>
            </div>
          ))}
        </dl>
      </FamilySection>
      <FamilySection title="Upcoming">
        {student.upcomingClass ? (
          <article className={familyCard + " flex flex-wrap items-center justify-between gap-3"}>
            <div className="min-w-0">
              <p className={familyMuted}>Next live class</p>
              <h3 className="mt-1 break-words text-sm font-bold">{student.upcomingClass.title}</h3>
              <p className={"mt-1 " + familyMuted}><time dateTime={student.upcomingClass.startsAt.toISOString()}>{student.upcomingClass.startsAt.toLocaleString()}</time></p>
            </div>
            <FamilyStatus confirmed>Confirmed</FamilyStatus>
          </article>
        ) : <FamilyEmpty title="No upcoming class" description="Your next confirmed live class will appear here." />}
      </FamilySection>
      <FamilySection title="Attendance history">
        <FamilyEmpty title="Attendance history is not yet recorded" description="Attendance and absence records are not available yet. Confirmed bookings do not indicate whether a learner attended a class." />
      </FamilySection>
    </FamilyPage>
  );
}
