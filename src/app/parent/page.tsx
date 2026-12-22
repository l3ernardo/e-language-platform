import type { ReactNode } from "react";
import Link from "next/link";

import { requireParentWorkspaceAccess } from "@/lib/guardians/parent-workspace";
import { getParentLearners, selectParentLearner } from "./parent-data";
import { ParentLearnerSelector } from "./parent-learner-selector";

type PageProps = { searchParams: Promise<{ student?: string }> };

const cardClass = "rounded-xl border border-[#e5e3e8] bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900";
const mutedClass = "text-xs leading-5 text-[#646173] dark:text-neutral-400";
const headingClass = "text-lg font-bold tracking-tight";

function DashboardCard({ title, description, href, action }: { title: string; description: ReactNode; href: string; action: string }) {
  return (
    <article className={cardClass + " flex min-h-[76px] flex-wrap items-center justify-between gap-x-4 gap-y-2"}>
      <div className="min-w-0 flex-1 basis-40">
        <h3 className="text-sm font-bold">{title}</h3>
        <div className={"mt-1 " + mutedClass}>{description}</div>
      </div>
      <Link href={href} className="shrink-0 rounded px-1 py-2 text-xs font-bold text-[#644797] hover:underline focus-visible:outline-2 focus-visible:outline-brand-violet dark:text-[#e5d7ff]">{action} <span aria-hidden="true">›</span></Link>
    </article>
  );
}

function AttendanceCard({ title, description, positive = false }: { title: string; description: string; positive?: boolean }) {
  return (
    <article className={cardClass}>
      <p className={mutedClass}>{title}</p>
      <p className={"my-1 text-3xl font-bold tabular-nums " + (positive ? "text-[#26735d] dark:text-emerald-300" : "")}><span aria-label="Not yet recorded">—</span></p>
      <p className={mutedClass}>{description}</p>
    </article>
  );
}

export default async function ParentOverviewPage({ searchParams }: PageProps) {
  const parent = await requireParentWorkspaceAccess();
  const params = await searchParams;
  const learners = await getParentLearners(parent.id);
  const student = selectParentLearner(learners, params.student);
  const firstName = parent.name.trim().split(/\s+/)[0] || parent.name;

  if (!student) {
    return (
      <div className="space-y-4">
        <header><h1 className="text-3xl font-bold tracking-tight">Welcome, {firstName}!</h1></header>
        <p className={cardClass + " text-sm text-brand-muted dark:text-neutral-300"}>No student profiles are currently linked to your account. Please contact your teacher to request access.</p>
      </div>
    );
  }

  const query = "?student=" + encodeURIComponent(student.id);
  const initials = student.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "L";
  const learnerDetails = [student.learningLanguage, student.proficiencyLevel, student.teacherName ? "Teacher: " + student.teacherName : null, student.status === "ACTIVE" ? null : student.status === "INACTIVE" ? "Inactive" : "Archived"].filter(Boolean).join(" / ");
  const latest = student.feedback[0];

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]">Welcome, {firstName}!</h1>
        <p className="mt-1 text-sm text-[#646173] dark:text-neutral-400">Stay connected to {student.name.trim().split(/\s+/)[0]}&apos;s learning journey.</p>
      </header>

      <section aria-label="Selected learner" className={cardClass + " flex flex-wrap items-center justify-between gap-3"}>
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eae5f5] text-sm font-bold text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]">{initials}</span>
          <div className="min-w-0">
            <h2 className="break-words text-base font-bold">{student.name}</h2>
            <p className={mutedClass}>{learnerDetails || "Learning profile not set"}</p>
          </div>
        </div>
        <ParentLearnerSelector learners={learners} selectedStudentId={student.id} action="/parent" />
      </section>

      <section aria-label="Attendance overview" className="grid gap-3 sm:grid-cols-2">
        <AttendanceCard title="Classes attended" description="Attendance not yet recorded" positive />
        <AttendanceCard title="Excused absence" description="Absences not yet recorded" />
      </section>

      <section className="rounded-lg bg-[#ece7f6] px-4 py-4 text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]">
        <h2 className="text-sm font-bold">Current Focus / Learning GPS</h2>
        <p className="mt-1 whitespace-pre-wrap text-sm leading-6">{student.currentFocus || "No current focus has been shared yet."}</p>
      </section>

      <section aria-labelledby="latest-feedback" className="space-y-2">
        <h2 id="latest-feedback" className={headingClass}>Latest Feedback &amp; Reports</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <DashboardCard title={latest ? latest.lessonTitle : "Class Feedback"} description={latest ? "Published / " + latest.lessonDate.toLocaleDateString() : "No published feedback yet"} href={"/parent/feedback" + query} action="View feedback" />
          <DashboardCard title="Learning Snapshot" description="No published snapshot yet" href={"/parent/feedback" + query + "#learning-documents"} action="View reports" />
        </div>
      </section>

      <section aria-labelledby="home-learning" className="space-y-2">
        <h2 id="home-learning" className={headingClass}>Learning at Home</h2>
        <DashboardCard title="Small moments, meaningful learning" description="No teacher-validated suggestions available yet." href={"/parent/learning-at-home" + query} action="View suggestions" />
      </section>

      <section aria-labelledby="upcoming" className="space-y-2">
        <h2 id="upcoming" className={headingClass}>Upcoming</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <DashboardCard title="Next live class" description={student.upcomingClass ? student.upcomingClass.title + " / " + student.upcomingClass.startsAt.toLocaleString() + " / Confirmed" : "No confirmed upcoming class"} href={"/parent/attendance" + query} action="View class" />
          <DashboardCard title="Family meetings" description="Meeting scheduling is not connected yet" href={"/parent/meetings" + query} action="View meetings" />
        </div>
      </section>
    </div>
  );
}
