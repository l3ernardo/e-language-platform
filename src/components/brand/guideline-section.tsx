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
    <section className="scroll-mt-6 space-y-5 rounded-xl border border-[#DCE0E9] bg-white p-5 sm:p-7">
      {eyebrow && (
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#665AF1]">
          {eyebrow}
        </p>
      )}
      <div className="max-w-3xl space-y-2">
        <h2 className="text-2xl font-bold text-[#10172F]">{title}</h2>
        <p className="leading-7 text-[#5A6075]">{description}</p>
      </div>
      {children}
    </section>
  );
}
