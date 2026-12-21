import type { ReactNode } from "react";

export function GuidelineSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="scroll-mt-6 space-y-5 rounded-xl border border-brand-border bg-white p-5 sm:p-7">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-violet">
          {eyebrow}
        </p>
      )}
      <div className="max-w-3xl space-y-2">
        <h2 className="text-2xl font-bold text-brand-text">{title}</h2>
        <p className="leading-7 text-brand-muted">{description}</p>
      </div>
      {children}
    </section>
  );
}
