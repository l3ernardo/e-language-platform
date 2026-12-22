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
    <nav aria-label="Student profile sections" className="min-w-0 border-t border-brand-border pt-2 dark:border-neutral-800">
      <ul className="flex flex-wrap gap-1.5">
        {studentProfileNavigationTabs.map((tab) => (
          <li key={tab.id}>
            <Link
              href={tab.id === "overview" ? basePath : `${basePath}?tab=${tab.id}`}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet ${
                activeTab === tab.id
                  ? "bg-brand-deep-navy text-white dark:bg-violet-950 dark:text-violet-100"
                  : "text-brand-muted hover:bg-[#eeebfa] hover:text-[#5141a5] dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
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
