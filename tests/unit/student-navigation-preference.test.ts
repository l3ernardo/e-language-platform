import { describe, expect, it } from "vitest";
import { parseStudentSidebarPreference, studentSidebarCookie, isStudentNavigationActive } from "@/lib/students/student-navigation-preference";

describe("student navigation preference", () => {
  it("defaults to collapsed for absent or invalid values", () => {
    for (const value of [undefined, "", "collapsed", "unexpected"]) {
      expect(parseStudentSidebarPreference(value)).toBe(false);
    }
  });
  it("restores the expanded preference", () => {
    expect(parseStudentSidebarPreference("expanded")).toBe(true);
  });
  it("serializes only a scoped presentation preference", () => {
    expect(studentSidebarCookie(true)).toBe("2connect-student-sidebar=expanded; Path=/student; Max-Age=31536000; SameSite=Lax");
    expect(studentSidebarCookie(false)).toContain("=collapsed;");
  });
  it("matches nested routes without activating the dashboard or unrelated prefixes", () => {
    expect(isStudentNavigationActive("/student", "/student")).toBe(true);
    expect(isStudentNavigationActive("/student/materials/abc", "/student")).toBe(false);
    expect(isStudentNavigationActive("/student/materials/abc", "/student/materials")).toBe(true);
    expect(isStudentNavigationActive("/student/materials-other", "/student/materials")).toBe(false);
  });
});
