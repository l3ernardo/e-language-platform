import { describe, expect, it } from "vitest";
import { isTeacherNavigationActive, parseTeacherSidebarPreference, teacherSidebarCookie } from "@/lib/dashboard/teacher-navigation-preference";

describe("teacher navigation preference", () => {
  it("preserves the existing expanded default for missing and invalid values", () => {
    for (const value of [undefined, "", "expanded", "unexpected"]) {
      expect(parseTeacherSidebarPreference(value)).toBe(true);
    }
  });
  it("restores a collapsed sidebar", () => {
    expect(parseTeacherSidebarPreference("collapsed")).toBe(false);
  });
  it("serializes only the teacher-specific preference", () => {
    expect(teacherSidebarCookie(true)).toBe("2we-teacher-sidebar=expanded; Path=/teacher; Max-Age=31536000; SameSite=Lax");
    expect(teacherSidebarCookie(false)).toContain("=collapsed;");
  });
  it("matches exact dashboard and nested section routes without prefix collisions", () => {
    expect(isTeacherNavigationActive("/teacher", "/teacher")).toBe(true);
    expect(isTeacherNavigationActive("/teacher/students/123", "/teacher")).toBe(false);
    expect(isTeacherNavigationActive("/teacher/students/123", "/teacher/students")).toBe(true);
    expect(isTeacherNavigationActive("/teacher/students-other", "/teacher/students")).toBe(false);
    expect(isTeacherNavigationActive("/teacher/transcripts", "/teacher/transcripts")).toBe(true);
  });
});
