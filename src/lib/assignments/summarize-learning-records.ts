import type { TeacherAssignmentDto } from "@/modules/assignments/application/dto/assignment-dto";

export function summarizeLearningRecords(assignments: readonly TeacherAssignmentDto[]) {
  const active = assignments.filter(item => item.status === "ACTIVE");
  const completed = assignments.filter(item => item.progress.state === "COMPLETED").sort((a, b) =>
    (b.progress.completedAt?.getTime() ?? 0) - (a.progress.completedAt?.getTime() ?? 0) || a.id.localeCompare(b.id));
  return {
    toDo: active.filter(item => item.progress.state === "NOT_STARTED").length,
    inProgress: active.filter(item => item.progress.state === "IN_PROGRESS").length,
    completedActive: active.filter(item => item.progress.state === "COMPLETED").length,
    completedHistorical: completed.length,
    revoked: assignments.filter(item => item.status === "REVOKED").length,
    completed,
  };
}
