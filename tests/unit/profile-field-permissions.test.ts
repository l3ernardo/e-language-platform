import { describe, expect, it } from "vitest";

import { canAccessProfileField } from "@/lib/profile-field-permissions";

describe("parent profile field permissions", () => {
  it("allows parents to view current focus", () => {
    expect(canAccessProfileField("PARENT", "learning.currentFocus", "VIEW")).toBe(true);
  });

  it("does not allow parents to edit current focus", () => {
    expect(canAccessProfileField("PARENT", "learning.currentFocus", "EDIT")).toBe(false);
  });

  it("keeps private teacher notes inaccessible to parents", () => {
    expect(canAccessProfileField("PARENT", "academic.privateNotes", "VIEW")).toBe(false);
  });

  it("keeps internal records inaccessible to parents", () => {
    expect(canAccessProfileField("PARENT", "academic.internalRecords", "VIEW")).toBe(false);
  });

  it("rejects unknown roles", () => {
    expect(canAccessProfileField("UNKNOWN", "learning.currentFocus", "VIEW")).toBe(false);
  });
});
