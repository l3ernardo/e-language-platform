export type LearningState = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
export type LearningFilter = "ALL" | LearningState;

export const learningFilters: readonly { value: LearningFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "NOT_STARTED", label: "To do" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Completed" },
];

export function filterLearningAssignments<T extends { status: "ACTIVE" | "REVOKED"; progress: { state: LearningState } }>(assignments: readonly T[], filter: LearningFilter): T[] {
  return assignments.filter((assignment) =>
    filter === "ALL" || (assignment.status === "ACTIVE" && assignment.progress.state === filter),
  );
}

export function learningStatusLabel(state: LearningState): string {
  return { NOT_STARTED: "Not started", IN_PROGRESS: "In progress", COMPLETED: "Completed" }[state];
}

export function learningActionLabel(state: LearningState): string {
  return { NOT_STARTED: "Start learning", IN_PROGRESS: "Continue learning", COMPLETED: "Review" }[state];
}
