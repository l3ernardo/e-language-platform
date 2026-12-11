
import Link from "next/link";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "learning", label: "Learning" },
  { id: "classes", label: "Classes" },
  { id: "academic-records", label: "Academic Records" },
  { id: "details", label: "Details" },
] as const;

export type StudentProfileTab =
  (typeof tabs)[number]["id"];

export function resolveStudentProfileTab(
  value: string | string[] | undefined,
): StudentProfileTab {
  return (
    tabs.find((tab) => tab.id === value)?.id ??
    "overview"
  );
}

export function StudentProfileTabs({
  studentId,
  activeTab,
}: {
  studentId: string;
  activeTab: StudentProfileTab;
}) {
  const basePath =
    `/teacher/students/${encodeURIComponent(studentId)}`;

  return (
    <nav
      aria-label="Student profile sections"
      className="border-b border-workspace-border dark:border-neutral-800"
    >
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {tabs.map((tab) => (
          <li key={tab.id}>
            <Link
              href={
                tab.id === "overview"
                  ? basePath
                  : `${basePath}?tab=${tab.id}`
              }
              aria-current={
                activeTab === tab.id
                  ? "page"
                  : undefined
              }
              className={`inline-flex min-h-11 items-center border-b-2 px-2 py-2 text-sm font-medium transition-colors duration-[180ms] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent ${
                activeTab === tab.id
                  ? "border-brand-accent text-brand-charcoal dark:border-brand-accent dark:text-white"
                  : "border-transparent text-neutral-600 hover:bg-brand-accent-soft hover:text-brand-charcoal dark:text-neutral-400 dark:hover:bg-brand-accent-soft dark:hover:text-brand-charcoal"
              }`}
            >
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
