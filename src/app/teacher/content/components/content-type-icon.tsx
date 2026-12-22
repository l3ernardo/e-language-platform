type ContentIconKind = "block" | "sequence" | "files" | "published" | "draft" | "archived";

const iconPaths: Record<ContentIconKind, string> = {
  block: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  sequence: "m12 3 9 5-9 5-9-5 9-5Z M3 12l9 5 9-5 M3 16l9 5 9-5",
  files: "M3 7h7l2 2h9v11H3z M3 7V4h7l2 3h7v2",
  published: "M20 11a8 8 0 1 1-5-7.4 M8 11l4 4 9-10",
  draft: "M12 20h9 M4 16l-1 5 5-1L21 7l-4-4z M14 6l4 4",
  archived: "M3 4h18v4H3z M5 8v12h14V8 M9 12h6",
};

const iconStyles: Record<ContentIconKind, string> = {
  block: "bg-[#eeebfa] text-[#5141a5] dark:bg-violet-950 dark:text-violet-200",
  sequence: "bg-[#e1f2f2] text-[#24666a] dark:bg-teal-950 dark:text-teal-200",
  files: "bg-[#eeebfa] text-[#5141a5] dark:bg-violet-950 dark:text-violet-200",
  published: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
  draft: "bg-[#fbf0d8] text-[#79510e] dark:bg-amber-950 dark:text-amber-200",
  archived: "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300",
};

export function ContentTypeIcon({ kind, compact = false }: { kind: ContentIconKind; compact?: boolean }) {
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-lg ${compact ? "size-9" : "size-12"} ${iconStyles[kind]}`}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" className={compact ? "size-5" : "size-6"}>
        <path d={iconPaths[kind]} />
      </svg>
    </span>
  );
}
