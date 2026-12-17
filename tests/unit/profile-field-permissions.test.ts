import { describe, expect, it } from "vitest";

import {
  canAccessProfileField,
  PROFILE_FIELDS,
  type ProfileField,
} from "@/lib/profile-field-permissions";

describe("canAccessProfileField", () => {
  it.each(["ADMIN", "TEACHER"] as const)(
    "%s can view, edit, and manage every profile field",
    (role) => {
      for (const field of PROFILE_FIELDS) {
        expect(canAccessProfileField(role, field, "VIEW")).toBe(true);
        expect(canAccessProfileField(role, field, "EDIT")).toBe(true);
        expect(canAccessProfileField(role, field, "MANAGE")).toBe(true);
      }
    },
  );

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

  it("does not grant access to fields outside the declared profile policy", () => {
    expect(
      canAccessProfileField("PARENT", "academic.privateNotes" as ProfileField),
    ).toBe(false);
  });
});
