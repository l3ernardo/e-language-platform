import { describe, expect, it } from "vitest";

import { getWorkspaceDestination } from "@/lib/workspace-routing";

describe("getWorkspaceDestination", () => {
  it.each([
    ["ADMIN", undefined, "/admin"],
    ["TEACHER", undefined, "/teacher"],
    ["PARENT", undefined, "/parent"],
    ["STUDENT", "ACTIVE", "/student"],
    ["STUDENT", null, "/unauthorized"],
    ["STUDENT", "INACTIVE", "/unauthorized"],
    ["STUDENT", "ARCHIVED", "/unauthorized"],
    ["UNKNOWN", "ACTIVE", "/unauthorized"],
  ] as const)(
    "routes role %s with profile status %s to %s",
    (role, studentProfileStatus, expected) => {
      expect(
        getWorkspaceDestination(role, studentProfileStatus),
      ).toBe(expected);
    },
  );
});
