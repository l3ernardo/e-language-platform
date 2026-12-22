import { describe, expect, it } from "vitest";
import { formatStudentClassSchedule, selectContinueLearning } from "@/lib/students/student-dashboard-presentation";

type Assignment = Parameters<typeof selectContinueLearning>[0][number];
function assignment(id: string, state: Assignment["progress"]["state"], status: Assignment["status"] = "ACTIVE", date = "2026-12-01") {
  return { id, capsuleTitle: id, status, assignedAt: new Date(date), progress: { state } };
}

describe("student dashboard presentation", () => {
  it("prefers in-progress assignments and then the newest unfinished active assignment", () => {
    const items = [
      assignment("revoked", "IN_PROGRESS", "REVOKED"),
      assignment("complete", "COMPLETED"),
      assignment("new", "NOT_STARTED", "ACTIVE", "2026-12-12"),
      assignment("older", "IN_PROGRESS"),
      assignment("resume", "IN_PROGRESS", "ACTIVE", "2026-12-10"),
    ];
    expect(selectContinueLearning(items)).toEqual({ id: "resume", title: "resume" });
    expect(selectContinueLearning(items.slice(0, 3))).toEqual({ id: "new", title: "new" });
    expect(selectContinueLearning(items.slice(0, 2))).toBeNull();
    expect(selectContinueLearning([])).toBeNull();
    expect(items[0].id).toBe("revoked");
  });

  it("uses the student timezone for dates and both ends of the class", () => {
    const lesson = { startsAt: "2027-02-25T22:00:00Z", endsAt: "2027-02-25T23:00:00Z", timeZone: "UTC" };
    expect(formatStudentClassSchedule(lesson, "America/Sao_Paulo")).toEqual({
      date: "Thursday, February 25", startTime: "7:00 PM", endTime: "8:00 PM", zoneLabel: "Local time",
    });
  });

  it("shows the next day if the class crosses midnight and falls back to the lesson timezone", () => {
    const lesson = { startsAt: "2027-02-25T23:30:00Z", endsAt: "2027-02-26T00:30:00Z", timeZone: "UTC" };
    expect(formatStudentClassSchedule(lesson, "not-a-zone")).toEqual({
      date: "Thursday, February 25", startTime: "11:30 PM", endTime: "Friday, February 26, 12:30 AM", zoneLabel: "UTC",
    });
  });

  it("distinguishes wall-clock times when a class spans a DST transition", () => {
    const lesson = { startsAt: "2027-11-07T05:30:00Z", endsAt: "2027-11-07T06:30:00Z", timeZone: "UTC" };
    const result = formatStudentClassSchedule(lesson, "America/New_York");
    expect(result.startTime).toContain("EDT");
    expect(result.endTime).toContain("EST");
  });
});
