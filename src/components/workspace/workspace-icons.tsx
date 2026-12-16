import type { SVGProps } from "react";

export type WorkspaceIconName = "Presentation" | "GraduationCap" | "HeartHandshake";

const paths: Record<WorkspaceIconName, string> = {
  Presentation: "M3 3h18v12H3z M12 15v6 M8 21l4-6 4 6 M7 11l3-3 3 2 4-4",
  GraduationCap: "M2 10l10-5 10 5-10 5z M6 12v5c4 3 8 3 12 0v-5 M22 10v6",
  HeartHandshake: "M12 21 3.5 12.5a5.5 5.5 0 0 1 8-7.5l.5.5.5-.5a5.5 5.5 0 0 1 8 7.5z M7 12l3-3 5 5 M10 15l2 2 M13 12l3 3",
};

export function WorkspaceIcon({ name, ...props }: SVGProps<SVGSVGElement> & { name: WorkspaceIconName }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props} aria-hidden="true" focusable="false">
      <path d={paths[name]} />
    </svg>
  );
}
