
import Link from "next/link";

const tabs = [
  { id: "overview", label: "Overview" },
  { id: "learning", label: "Learning" },
  { id: "classes", label: "Classes" },
  { id: "academic-records", label: "Academic Records" },
  { id: "notes", label: "Notes" },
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
      className="border-b border-neutral-200 dark:border-neutral-800"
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
              className={`inline-flex min-h-11 items-center border-b-2 px-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
                activeTab === tab.id
                  ? "border-neutral-900 text-neutral-900 dark:border-white dark:text-white"
                  : "border-transparent text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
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
