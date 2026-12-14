
import { describe, expect, it } from "vitest";
import { isUserRole } from "@/lib/auth-roles";

describe("isUserRole", () => {
  it.each(["ADMIN", "TEACHER", "STUDENT", "PARENT"])(
    "accepts the valid role %s",
    (role) => {
      expect(isUserRole(role)).toBe(true);
    },
  );

  it.each([
    "SUPERUSER",
    "",
    null,
    undefined,
    123,
    {},
  ])("rejects the invalid value %s", (value) => {
    expect(isUserRole(value)).toBe(false);
  });
});
