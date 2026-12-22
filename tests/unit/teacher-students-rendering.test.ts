import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ status: "" }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) =>
    createElement("a", { ...props, href }, children),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(navigation.status ? { status: navigation.status } : {}),
}));

import { StudentsTable } from "@/app/teacher/students/students-table";
import { StudentProfileTabs } from "@/app/teacher/students/components/student-profile-tabs";
import type { StudentDirectoryItem } from "@/lib/students/student-directory";

const students: StudentDirectoryItem[] = [
  { id: "student/a", name: "Emma Johnson", preferredName: null, email: null, learningLanguage: "English",
    proficiencyLevel: "A1", currentFocus: "First encounters", status: "ACTIVE", statusReason: null,
    learningStatus: "ON_TRACK", learningStatusDetail: "No overdue assignments" },
  { id: "student-b", name: "Daniel Lee", preferredName: null, email: null, learningLanguage: null,
    proficiencyLevel: null, currentFocus: null, status: "ARCHIVED", statusReason: null,
    learningStatus: "NO_ACTIVE_LEARNING", learningStatusDetail: "No active assignments" },
];

describe("teacher student workspace presentation", () => {
  it("renders student identity, actual status, focus and accessible profile links", () => {
    navigation.status = "";
    const html = renderToStaticMarkup(createElement(StudentsTable, { students }));
    expect(html).toContain("Showing 2 of 2 students");
    expect(html).toContain("Emma Johnson");
    expect(html).toContain("First encounters");
    expect(html).toContain("Archived");
    expect(html).toContain("No active learning");
    expect(html).toContain('aria-label="View profile for Emma Johnson"');
    expect(html).toContain('href="/teacher/students/student%2Fa"');
  });

  it("honors the dashboard academic-status deep link", () => {
    navigation.status = "ACTIVE";
    const html = renderToStaticMarkup(createElement(StudentsTable, { students }));
    expect(html).toContain("Showing 1 of 2 students");
    expect(html).toContain("Emma Johnson");
    expect(html).not.toContain("Daniel Lee");
    expect(html).toContain("Clear filters");
    navigation.status = "";
  });

  it("provides a registration link when there are no students", () => {
    const html = renderToStaticMarkup(createElement(StudentsTable, { students: [] }));
    expect(html).toContain("No students registered yet");
    expect(html).toContain('href="/teacher/students/create"');
  });

  it("marks the current profile tab and preserves real tab URLs", () => {
    const html = renderToStaticMarkup(createElement(StudentProfileTabs, { studentId: "student/a", activeTab: "notes" }));
    expect(html).toContain('href="/teacher/students/student%2Fa?tab=notes"');
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('href="/teacher/students/student%2Fa?tab=progress"');
  });
});
