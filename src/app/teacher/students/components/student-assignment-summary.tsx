import type {
  TeacherAssignmentDto,
} from "@/modules/assignments/application/dto/assignment-dto";

export function getStudentAssignmentSummaryCounts(
  assignments:
    readonly TeacherAssignmentDto[],
) {
  return {
    total: assignments.length,
    active: assignments.filter(
      (assignment) =>
        assignment.status === "ACTIVE",
    ).length,
    revoked: assignments.filter(
      (assignment) =>
        assignment.status === "REVOKED",
    ).length,
    notStarted: assignments.filter(
      (assignment) =>
        assignment.progress.state ===
        "NOT_STARTED",
    ).length,
    inProgress: assignments.filter(
      (assignment) =>
        assignment.progress.state ===
        "IN_PROGRESS",
    ).length,
    completed: assignments.filter(
      (assignment) =>
        assignment.progress.state ===
        "COMPLETED",
    ).length,
  };
}

export function StudentAssignmentSummary({
  assignments,
}: {
  assignments:
    readonly TeacherAssignmentDto[];
}) {
  const counts =
    getStudentAssignmentSummaryCounts(
      assignments,
    );

  const metrics = [
    ["Total", counts.total],
    ["Active", counts.active],
    ["Revoked", counts.revoked],
    ["Not started", counts.notStarted],
    ["In progress", counts.inProgress],
    ["Completed", counts.completed],
  ] as const;

  return (
    <dl className="grid grid-cols-2 gap-3 @min-[32rem]:grid-cols-3 @min-[60rem]:grid-cols-6">
      {metrics.map(
        ([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-brand-border bg-[#f5f4fa] p-3 dark:border-neutral-800 dark:bg-neutral-800/50"
          >
            <dt className="text-xs text-brand-muted dark:text-neutral-400">
              {label}
            </dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-brand-deep-navy dark:text-neutral-100">
              {value}
            </dd>
          </div>
        ),
      )}
    </dl>
  );
}
