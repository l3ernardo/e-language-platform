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
    <section className="scroll-mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
          {eyebrow}
        </p>
      )}
      <div className="max-w-3xl space-y-2">
        <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
        <p className="leading-7 text-slate-600">{description}</p>
      </div>
      {children}
    </section>
  );
}
