import { describe, expect, it } from "vitest";
import { classifyAcademicClass } from "@/lib/students/student-academic-classification";

describe("academic class classification", () => {
  const now = new Date("2027-02-01T12:00:00Z");
  const future = { status: "PUBLISHED", bookingStatus: "CONFIRMED", startsAt: new Date(now.getTime() + 1), endsAt: new Date(now.getTime() + 3600000) };
  it("counts only future confirmed classes as upcoming", () => {
    expect(classifyAcademicClass(future, now)).toBe("upcoming");
    expect(classifyAcademicClass({ ...future, startsAt: now }, now)).toBe("ongoing");
    expect(classifyAcademicClass({ ...future, bookingStatus: "REQUESTED" }, now)).toBe("pending");
    expect(classifyAcademicClass({ ...future, bookingStatus: "CANCELLED" }, now)).toBe("other");
  });
  it("classifies elapsed published or completed confirmed lessons as completed", () => {
    const past = { ...future, startsAt: new Date(now.getTime() - 3600000), endsAt: now };
    expect(classifyAcademicClass(past, now)).toBe("completed");
    expect(classifyAcademicClass({ ...past, bookingStatus: "REQUESTED" }, now)).toBe("other");
    expect(classifyAcademicClass({ ...past, status: "COMPLETED" }, now)).toBe("completed");
    expect(classifyAcademicClass({ ...future, status: "COMPLETED" }, now)).toBe("other");
  });
});
