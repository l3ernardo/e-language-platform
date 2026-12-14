
import { describe, expect, it } from "vitest";

import { canAccessPermission } from "@/lib/auth-permissions";

describe("canAccessPermission", () => {
  it.each([
    ["ADMIN", "teacher-workspace"],
    ["ADMIN", "administrative-functions"],
    ["TEACHER", "teacher-workspace"],
    ["STUDENT", "student-learning-space"],
    ["PARENT", "parent-learning-space"],
  ] as const)(
    "allows %s to access %s",
    (role, permission) => {
      expect(canAccessPermission(role, permission)).toBe(true);
    },
  );

  it.each([
    ["ADMIN", "student-learning-space"],
    ["TEACHER", "student-learning-space"],
    ["TEACHER", "administrative-functions"],
    ["STUDENT", "teacher-workspace"],
    ["STUDENT", "administrative-functions"],
    ["PARENT", "student-learning-space"],
    ["PARENT", "teacher-workspace"],
    ["PARENT", "administrative-functions"],
  ] as const)(
    "denies %s access to %s",
    (role, permission) => {
      expect(canAccessPermission(role, permission)).toBe(false);
    },
  );

  it.each([
    null,
    undefined,
    "",
    "UNKNOWN",
    123,
  ])("denies invalid roles: %s", (role) => {
    expect(
      canAccessPermission(role, "teacher-workspace"),
    ).toBe(false);
  });
});
