import { describe, expect, it } from "vitest";

import {
  resolveStudentProfileTab,
  studentProfileNavigationTabs,
} from "@/app/teacher/students/components/student-profile-tabs";

describe("student profile navigation", () => {
  it("shows only the primary student workspace sections", () => {
    expect(studentProfileNavigationTabs.map((tab) => tab.id)).toEqual([
      "overview",
      "progress",
      "attendance",
      "assessments",
      "learning-gps",
      "notes",
    ]);
  });

  it("keeps legacy classes, academic records and details destinations routable", () => {
    expect(resolveStudentProfileTab("classes")).toBe("classes");
    expect(resolveStudentProfileTab("academic-records")).toBe("academic-records");
    expect(resolveStudentProfileTab("details")).toBe("details");
  });

  it("continues to resolve the former Learning tab to Progress", () => {
    expect(resolveStudentProfileTab("learning")).toBe("progress");
  });

  it("falls back to Overview for unknown destinations", () => {
    expect(resolveStudentProfileTab("unknown")).toBe("overview");
    expect(resolveStudentProfileTab(undefined)).toBe("overview");
  });
});
