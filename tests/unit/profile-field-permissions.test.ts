import { describe, expect, it } from "vitest";

import {
  canAccessProfileField,
  getPermittedProfileValue,
  PROFILE_FIELDS,
} from "@/lib/profile-field-permissions";

describe("canAccessProfileField", () => {
  it("allows TEACHER to view, edit, and manage every profile field",
    () => {
      for (const field of PROFILE_FIELDS) {
        expect(canAccessProfileField("TEACHER", field, "VIEW")).toBe(true);
        expect(canAccessProfileField("TEACHER", field, "EDIT")).toBe(true);
        expect(canAccessProfileField("TEACHER", field, "MANAGE")).toBe(true);
      }
    },
  );

  it("denies ADMIN all student profile fields and actions", () => {
    for (const field of PROFILE_FIELDS) {
      expect(canAccessProfileField("ADMIN", field, "VIEW")).toBe(false);
      expect(canAccessProfileField("ADMIN", field, "EDIT")).toBe(false);
      expect(canAccessProfileField("ADMIN", field, "MANAGE")).toBe(false);
    }
  });

  it.each([
    "personal.name",
    "personal.preferredName",
    "personal.email",
    "personal.phone",
    "learning.language",
    "learning.proficiencyLevel",
    "learning.goals",
    "learning.currentFocus",
    "enrollment.status",
    "academic.progress",
    "academic.attendance",
    "academic.assessments",
    "academic.publishedFeedback",
  ] as const)(
    "allows students to view their own %s",
    (field) => {
      expect(canAccessProfileField("STUDENT", field)).toBe(true);
    },
  );

  it.each([
    "personal.dateOfBirth",
    "personal.guardianContact",
    "enrollment.statusReason",
    "enrollment.statusHistory",
    "enrollment.expectedReturnDate",
    "academic.privateNotes",
    "academic.internalRecords",
  ] as const)(
    "denies students access to %s",
    (field) => {
      expect(canAccessProfileField("STUDENT", field)).toBe(false);
    },
  );

  it.each([
    "personal.name",
    "personal.preferredName",
    "learning.language",
    "learning.proficiencyLevel",
    "learning.goals",
    "enrollment.status",
    "academic.progress",
    "academic.attendance",
    "academic.publishedFeedback",
  ] as const)(
    "allows parents to view linked-student %s",
    (field) => {
      expect(canAccessProfileField("PARENT", field)).toBe(true);
    },
  );

  it.each([
    "personal.email",
    "personal.phone",
    "personal.dateOfBirth",
    "personal.guardianContact",
    "learning.currentFocus",
    "enrollment.statusReason",
    "enrollment.statusHistory",
    "enrollment.expectedReturnDate",
    "academic.assessments",
    "academic.privateNotes",
    "academic.internalRecords",
  ] as const)(
    "denies parents access to %s",
    (field) => {
      expect(canAccessProfileField("PARENT", field)).toBe(false);
    },
  );

  it.each(["STUDENT", "PARENT"] as const)(
    "keeps %s profile fields read-only",
    (role) => {
      for (const field of PROFILE_FIELDS) {
        expect(canAccessProfileField(role, field, "EDIT")).toBe(false);
        expect(canAccessProfileField(role, field, "MANAGE")).toBe(false);
      }
    },
  );

  it.each([null, undefined, "", "UNKNOWN", 123])(
    "denies invalid role %s",
    (role) => {
      expect(
        canAccessProfileField(role, "academic.privateNotes"),
      ).toBe(false);
    },
  );

  it("returns null instead of a restricted field value", () => {
    expect(
      getPermittedProfileValue(
        "PARENT",
        "academic.privateNotes",
        "confidential teacher note",
      ),
    ).toBeNull();
  });

  it("returns a permitted field value unchanged", () => {
    expect(
      getPermittedProfileValue(
        "PARENT",
        "academic.publishedFeedback",
        "published feedback",
      ),
    ).toBe("published feedback");
  });
});
