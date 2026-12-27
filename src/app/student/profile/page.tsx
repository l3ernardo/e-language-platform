import Link from "next/link";
import { PhotoForm } from "./photo-form";
import { Suspense, type ReactNode } from "react";
import { requireStudentWorkspaceAccess } from "@/lib/students/student-workspace";
import { prisma } from "@/lib/prisma";
import { StudentPage, StudentStatus, studentCard, studentFocus, studentMuted } from "../components/student-page-ui";

function Field({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-xs text-brand-muted dark:text-neutral-400">{label}</dt>
      <dd className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm font-semibold">{value?.trim() || "Not provided"}</dd>
    </div>
  );
}

function Panel({ title, children, edit }: { title: string; children: ReactNode; edit?: string }) {
  return <section className={studentCard + " space-y-4"}>
    <div className="flex items-center justify-between gap-2"><h3 className="text-base font-bold tracking-tight">{title}</h3>{edit && <Link href={`/student/profile/edit?section=${edit}`} className="text-sm font-semibold text-brand-violet">Edit</Link>}</div>
    {children}
  </section>;
}

async function StudentProfile() {
  const { student, user } = await requireStudentWorkspaceAccess();
  const photo = await prisma.user.findUnique({ where: { id: user.id }, select: { image: true } });
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("") || "S";
  const teacher = student.teacherId ? await prisma.user.findUnique({
    where: { id: student.teacherId },
    select: { name: true },
  }) : null;
  const teacherInitials = teacher?.name?.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("");
  return (
    <StudentPage title="My Profile" description="A little more about you and your learning journey." icon="profile">
      <section aria-label="Student identity" className={studentFocus + " flex items-center gap-4"}>
        <PhotoForm image={photo?.image ?? null} initials={initials} />
        <span aria-hidden="true" className="hidden size-14 shrink-0 place-items-center rounded-full bg-[#ded7f6] text-xl font-bold text-[#5141a5] dark:bg-[#382c50] dark:text-violet-200 sm:size-16">{initials}</span>
        <div className="min-w-0 space-y-1">
          <h3 className="break-words text-xl font-bold sm:text-2xl">{student.name}</h3>
          <p className={studentMuted}>{[student.learningLanguage, student.proficiencyLevel].filter(Boolean).join(" · ") || "Student profile"}</p>
          <StudentStatus tone="green">Active student</StudentStatus>
        </div>
      </section>
      <Panel title="Personal Information" edit="personal">
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Field label="Full name" value={student.name} />
          <Field label="Date of birth" value={student.dateOfBirth?.toISOString().slice(0, 10)} />
          <Field label="Preferred name" value={student.preferredName} />
          <Field label="Email" value={student.email} />
          <Field label="Phone number" value={student.phone} />
          <Field label="Time zone" value={student.timeZone} />
        </dl>
      </Panel>
      <Panel title="My Learning Profile" edit="learning">
        <dl className="grid gap-4 sm:grid-cols-2">
          <Field label="My goals" value={student.learningGoals} />
          <Field label="Current focus" value={student.currentFocus} />
          <Field label="My interests" value={student.learningInterests} />
          <Field label="Previous learning experience" value={student.previousLearningExperience} />
        </dl>
      </Panel>
      <Panel title="Academic Information">
        <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Field label="Learning language" value={student.learningLanguage} />
          <Field label="Current level" value={student.proficiencyLevel} />
          <Field label="Academic status" value="Active" />
        </dl>
        {teacher && <div className="flex items-center gap-3 border-t border-brand-border pt-3 dark:border-neutral-800">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-[#eeebfa] text-xs font-bold text-[#5141a5] dark:bg-[#28213e] dark:text-violet-200">{teacherInitials}</span>
          <div><p className="text-sm font-semibold">{teacher.name}</p><p className="text-xs text-brand-muted dark:text-neutral-400">Your teacher</p></div>
        </div>}
      </Panel>
      <Panel title="Account Settings">
        <div className="space-y-3"><Link className="block text-sm font-semibold text-brand-violet" href="/student/profile/account">Account settings and password ›</Link><p className={studentMuted}>Contact your teacher to request identity changes.</p></div>
      </Panel>
    </StudentPage>
  );
}

export default function StudentProfilePage() {
  return <Suspense fallback={<p role="status" aria-busy="true" className="text-sm text-brand-muted dark:text-neutral-400">Loading your profile...</p>}><StudentProfile /></Suspense>;
}
