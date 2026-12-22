import Link from "next/link";
import type { ReactNode } from "react";

export const studentCard = "min-w-0 rounded-xl border border-brand-border bg-white p-4 sm:p-[18px] text-brand-deep-navy dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100";
export const studentMuted = "text-sm leading-6 text-brand-muted dark:text-neutral-400";
export const studentFocus = "min-w-0 rounded-xl bg-[#eeebfa] p-4 sm:p-[18px] dark:bg-[#28213e]";
export const studentFocusText = "text-[#5141a5] dark:text-violet-200";
export const studentFocusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

const paths = {
  learning: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M12 4v16",
  calendar: "M5 5h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 2v6 M17 2v6 M3 10h18",
  feedback: "M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2z",
  focus: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  profile: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M4 21v-2a8 8 0 0 1 16 0v2",
  video: "M3 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M17 10l6-4v12l-6-4",
} as const;

export function StudentIcon({ name, className = "size-5 text-brand-violet dark:text-violet-300" }: { name: keyof typeof paths; className?: string }) {
  return <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={"shrink-0 " + className}><path d={paths[name]} /></svg>;
}

export function StudentPage({ title, description, icon, children }: { title: string; description?: string; icon: keyof typeof paths; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <header className="space-y-1">
        <h2 className="flex min-w-0 items-center gap-2.5 text-2xl leading-tight font-bold tracking-tight text-brand-deep-navy sm:text-[32px] dark:text-neutral-100"><StudentIcon name={icon} className="size-7 text-brand-violet dark:text-violet-300" /><span className="break-words">{title}</span></h2>
        {description && <p className={studentMuted}>{description}</p>}
      </header>
      {children}
    </div>
  );
}

export function StudentSection({ title, description, children, id }: { title: string; description?: string; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="min-w-0 space-y-3 scroll-mt-24">
      <header className="space-y-0.5">
        <h3 className="text-lg font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">{title}</h3>
        {description && <p className={studentMuted}>{description}</p>}
      </header>
      {children}
    </section>
  );
}

export function StudentMetric({ label, value, description, tone = "default" }: { label: string; value: number | string; description?: string; tone?: "default" | "violet" | "green" | "amber" }) {
  const colours = { default: "text-brand-deep-navy dark:text-neutral-100", violet: studentFocusText, green: "text-[#215d43] dark:text-emerald-200", amber: "text-[#79510e] dark:text-amber-200" };
  return (
    <div className={studentCard + " space-y-1"}>
      <dt className="break-words text-xs font-medium text-brand-muted dark:text-neutral-400">{label}</dt>
      <dd className={"break-words text-3xl leading-tight font-bold tabular-nums " + colours[tone]}>{value}</dd>
      {description && <dd className="break-words text-xs leading-5 text-brand-muted dark:text-neutral-400">{description}</dd>}
    </div>
  );
}

export function StudentStatus({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "violet" | "green" | "amber" | "red" }) {
  const styles = {
    neutral: "bg-[#f5f4fa] text-brand-muted dark:bg-neutral-800 dark:text-neutral-300",
    violet: "bg-[#eeebfa] text-[#5141a5] dark:bg-[#382c50] dark:text-violet-200",
    green: "bg-[#e3f4e9] text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200",
    amber: "bg-[#fbf0d8] text-[#79510e] dark:bg-amber-950 dark:text-amber-200",
    red: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  };
  return <span className={"inline-flex max-w-full items-center break-words rounded-full px-3 py-1 text-xs leading-5 font-semibold " + styles[tone]}>{children}</span>;
}

export function StudentEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <div className={studentCard + " space-y-1"}>
      <p className="font-semibold">{title}</p>
      {description && <p className={studentMuted}>{description}</p>}
    </div>
  );
}

export function StudentLink({ href, children, label, primary = false, className = "" }: { href: string; children: ReactNode; label?: string; primary?: boolean; className?: string }) {
  return <Link href={href} aria-label={label} className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg px-3 py-2 text-center text-sm font-semibold ${primary ? "bg-brand-deep-navy text-white hover:brightness-125 dark:bg-violet-700" : "text-[#5141a5] hover:underline dark:text-violet-200"} ${studentFocusRing} ${className}`}>{children}{!primary && <span aria-hidden="true">›</span>}</Link>;
}
