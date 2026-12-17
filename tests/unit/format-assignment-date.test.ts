import { describe, expect, it, vi } from "vitest";
import { formatAssignmentDate } from "@/lib/assignments/format-assignment-date";

describe("assignment date formatting", () => {
  it("renders the English calendar date without a timezone shift", () => {
    expect(formatAssignmentDate(new Date("2026-12-30T00:00:00.000Z"))).toBe("Dec 30, 2026");
  });
  it("remains deterministic for a timestamp near midnight UTC", () => {
    expect(formatAssignmentDate(new Date("2027-01-01T00:01:00.000Z"))).toBe("Jan 1, 2027");
  });
  it("does not depend on browser or server default locale", () => {
    const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    try {
      expect(formatAssignmentDate(new Date("2026-12-30T00:00:00.000Z"))).toBe("Dec 30, 2026");
      expect(spy).not.toHaveBeenCalled();
    } finally { spy.mockRestore(); }
  });
});
