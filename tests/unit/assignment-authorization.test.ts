import { describe, expect, it } from "vitest";

import {
  isActiveLinkedStudent,
  isAccountSuspended,
  isCurrentStudent,
  isCurrentTeacher,
} from "@/modules/assignments/domain/assignment-authorization";

const now =
  new Date("2026-12-07T12:00:00Z");

describe("assignment authorization", () => {
  it("accepts active unsuspended teachers", () => {
    expect(
      isCurrentTeacher(
        {
          id: "teacher",
          role: "TEACHER",
          banned: false,
          banExpires: null,
        },
        now,
      ),
    ).toBe(true);
  });

  it("rejects ADMIN accounts as teachers", () => {
    expect(
      isCurrentTeacher(
        {
          id: "admin",
          role: "ADMIN",
          banned: false,
          banExpires: null,
        },
        now,
      ),
    ).toBe(false);
  });

  it("applies suspension expiration semantics", () => {
    expect(
      isAccountSuspended(
        {
          id: "teacher",
          role: "TEACHER",
          banned: true,
          banExpires: new Date(
            "2026-12-08T12:00:00Z",
          ),
        },
        now,
      ),
    ).toBe(true);
    expect(
      isAccountSuspended(
        {
          id: "teacher",
          role: "TEACHER",
          banned: true,
          banExpires: new Date(
            "2026-12-06T12:00:00Z",
          ),
        },
        now,
      ),
    ).toBe(false);
  });

  it("accepts active unsuspended students", () => {
    expect(
      isCurrentStudent(
        {
          id: "student",
          role: "STUDENT",
          banned: false,
          banExpires: null,
        },
        now,
      ),
    ).toBe(true);
  });

  it("requires an active linked student profile", () => {
    expect(
      isActiveLinkedStudent(
        {
          status: "ACTIVE",
          userId: "student-user",
        },
        "student-user",
      ),
    ).toBe(true);
    expect(
      isActiveLinkedStudent(
        {
          status: "INACTIVE",
          userId: "student-user",
        },
        "student-user",
      ),
    ).toBe(false);
  });

  it("rejects former account linkage", () => {
    expect(
      isActiveLinkedStudent(
        {
          status: "ACTIVE",
          userId: "old-account",
        },
        "new-account",
      ),
    ).toBe(false);
  });
});
