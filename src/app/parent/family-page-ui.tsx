import type { ReactNode } from "react";
import Link from "next/link";
import { ParentLearnerSelector } from "./parent-learner-selector";

export const familyCard = "rounded-xl border border-[#e5e3e8] bg-white px-4 py-4 dark:border-neutral-800 dark:bg-neutral-900";
export const familyMuted = "text-xs leading-5 text-[#646173] dark:text-neutral-400";
export const familySectionTitle = "text-lg font-bold tracking-tight";
export const familyFocus = "rounded-lg bg-[#ece7f6] px-4 py-4 text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]";

type Learner = {
  id: string;
  name: string;
  learningLanguage: string | null;
  proficiencyLevel: string | null;
  teacherName?: string | null;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
};

export function FamilyPage({ title, description, learner, learners, action, children }: {
  title: string;
  description?: string;
  learner: Learner | null;
  learners: { id: string; name: string }[];
  action: string;
  children?: ReactNode;
}) {
  const initials = learner?.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "L";
  const details = learner ? [learner.learningLanguage, learner.proficiencyLevel, learner.teacherName ? "Teacher: " + learner.teacherName : null, learner.status === "ACTIVE" ? null : learner.status === "INACTIVE" ? "Inactive" : "Archived"].filter(Boolean).join(" / ") : "";

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight sm:text-[32px]">{title}</h1>
        {description ? <p className="mt-1 text-sm text-[#646173] dark:text-neutral-400">{description}</p> : null}
      </header>
      {learner ? (
        <>
          <section aria-label="Selected learner" className={familyCard + " flex flex-wrap items-center justify-between gap-3"}>
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eae5f5] text-sm font-bold text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]">{initials}</span>
              <div className="min-w-0">
                <h2 className="break-words text-base font-bold">{learner.name}</h2>
                <p className={familyMuted}>{details || "Learning profile not set"}</p>
              </div>
            </div>
            <ParentLearnerSelector learners={learners} selectedStudentId={learner.id} action={action} />
          </section>
          {children}
        </>
      ) : <FamilyEmpty title="No learner linked" description="No student profiles are currently linked to your account. Please contact your teacher to request access." />}
    </div>
  );
}

export function FamilySection({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="space-y-2">
      <h2 className={familySectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

export function FamilyEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className={familyCard + " flex flex-col items-start gap-1"}>
      <p className="text-sm font-bold">{title}</p>
      <p className={familyMuted}>{description}</p>
    </div>
  );
}

export function FamilyLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="inline-flex min-h-9 items-center gap-1 rounded px-1 text-xs font-bold text-[#644797] hover:underline focus-visible:outline-2 focus-visible:outline-brand-violet dark:text-[#e5d7ff]">{children} <span aria-hidden="true">›</span></Link>;
}

export function FamilyStatus({ children, confirmed = false }: { children: ReactNode; confirmed?: boolean }) {
  return <span className={"inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-medium " + (confirmed ? "bg-[#e4f2eb] text-[#26735d] dark:bg-emerald-950 dark:text-emerald-200" : "bg-[#eae5f5] text-[#644797] dark:bg-[#382c50] dark:text-[#e5d7ff]")}>{children}</span>;
}
