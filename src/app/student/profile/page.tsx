import { Suspense } from "react";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { StudentIcon, StudentPage, StudentStatus, studentCard, studentFocus, studentFocusText, studentMuted } from "../components/student-page-ui";

const statusLabels = { ACTIVE: "Active", INACTIVE: "Inactive", ARCHIVED: "Archived" } as const;

function ProfileField({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs font-medium text-brand-muted dark:text-neutral-400">{label}</dt>
      <dd className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm font-medium text-brand-deep-navy dark:text-neutral-100">{value?.trim() || "Not provided"}</dd>
    </div>
  );
}

async function StudentProfile() {
  const { student } = await requireStudentWorkspaceAccess();
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("") || "S";
  const learningIdentity = [student.learningLanguage?.trim(), student.proficiencyLevel?.trim()].filter(Boolean).join(" · ");
  const focus = student.currentFocus?.trim();
  return (
    <StudentPage title="My Profile" description="Your personal information and learning profile." icon="profile">
      <section aria-label="Student identity" className={studentCard + " flex flex-wrap items-center gap-4"}>
        <span aria-hidden="true" className="grid size-16 shrink-0 place-items-center rounded-full bg-[#eeebfa] text-xl font-bold text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200">{initials}</span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="break-words [overflow-wrap:anywhere] text-xl font-bold sm:text-2xl">{student.name}</h3>
          {learningIdentity && <p className="break-words text-sm text-brand-muted dark:text-neutral-400">{learningIdentity}</p>}
        </div>
        <StudentStatus tone={student.status === "ACTIVE" ? "green" : "neutral"}>{statusLabels[student.status]} student</StudentStatus>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section aria-labelledby="personal-information-heading" className={studentCard + " space-y-4"}>
          <h3 id="personal-information-heading" className="flex items-center gap-2 text-base font-bold"><StudentIcon name="profile" /> Personal Information</h3>
          <dl className="grid gap-4 border-t border-brand-border pt-4 dark:border-neutral-800 sm:grid-cols-2">
            <ProfileField label="Name" value={student.name} />
            <ProfileField label="Preferred name" value={student.preferredName} />
            <ProfileField label="Email" value={student.email} />
            <ProfileField label="Phone" value={student.phone} />
          </dl>
        </section>
        <section aria-labelledby="learning-profile-heading" className={studentCard + " space-y-4"}>
          <h3 id="learning-profile-heading" className="flex items-center gap-2 text-base font-bold"><StudentIcon name="learning" /> Learning Profile</h3>
          <dl className="grid gap-4 border-t border-brand-border pt-4 dark:border-neutral-800 sm:grid-cols-2">
            <ProfileField label="Learning language" value={student.learningLanguage} />
            <ProfileField label="Current level" value={student.proficiencyLevel} />
            <div className="sm:col-span-2"><ProfileField label="Learning goals" value={student.learningGoals} /></div>
          </dl>
        </section>
      </div>
      <section aria-labelledby="profile-focus-heading" className={studentFocus + " space-y-2"}>
        <h3 id="profile-focus-heading" className={"flex items-center gap-2 text-sm font-bold " + studentFocusText}><StudentIcon name="focus" className="size-5 text-current" /> Your Current Focus · Learning GPS</h3>
        {focus ? <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-lg font-bold text-brand-deep-navy dark:text-neutral-100">{focus}</p> : <p className={studentMuted}>Your learning focus will appear here once your teacher sets it.</p>}
      </section>
      <section aria-labelledby="academic-status-heading" className={studentCard + " space-y-2"}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="academic-status-heading" className="text-base font-bold">Academic status</h3>
          <StudentStatus tone={student.status === "ACTIVE" ? "green" : "neutral"}>{statusLabels[student.status]}</StudentStatus>
        </div>
        <p className={studentMuted}>Your status is managed by the school. Contact your teacher if you have questions or believe this information is incorrect.</p>
      </section>
    </StudentPage>
  );
}

export default function StudentProfilePage() {
  return <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading your profile...</p>}><StudentProfile /></Suspense>;
}
