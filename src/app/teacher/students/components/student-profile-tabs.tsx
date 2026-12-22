import Link from "next/link";

export const studentProfileNavigationTabs = [
  { id: "overview", label: "Overview" },
  { id: "progress", label: "Progress" },
  { id: "attendance", label: "Attendance" },
  { id: "assessments", label: "Assessments" },
  { id: "learning-gps", label: "Learning GPS" },
  { id: "notes", label: "Notes" },
] as const;

// Keep legacy destinations routable for existing actions and saved links,
// without exposing them as primary student-profile navigation.
const supportedTabs = [
  ...studentProfileNavigationTabs.map((tab) => tab.id),
  "classes",
  "academic-records",
  "details",
] as const;

export type StudentProfileTab = (typeof supportedTabs)[number];

export function resolveStudentProfileTab(value: string | string[] | undefined): StudentProfileTab {
  const requested = Array.isArray(value) ? value[0] : value;
  // Preserve existing deep links after Learning is renamed Progress.
  if (requested === "learning") return "progress";
  return supportedTabs.includes(requested as StudentProfileTab)
    ? (requested as StudentProfileTab)
    : "overview";
}

export function StudentProfileTabs({ studentId, activeTab }: {
  studentId: string;
  activeTab: StudentProfileTab;
}) {
  const basePath = `/teacher/students/${encodeURIComponent(studentId)}`;
  return (
    <nav aria-label="Student profile sections" className="border-b border-brand-border dark:border-neutral-800">
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {studentProfileNavigationTabs.map((tab) => (
          <li key={tab.id}>
            <Link
              href={tab.id === "overview" ? basePath : `${basePath}?tab=${tab.id}`}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center border-b-2 px-2 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${
                activeTab === tab.id
                  ? "border-brand-deep-navy text-brand-deep-navy dark:border-neutral-100 dark:text-neutral-100"
                  : "border-transparent text-brand-muted hover:text-brand-deep-navy dark:text-neutral-400 dark:hover:text-neutral-100"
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
