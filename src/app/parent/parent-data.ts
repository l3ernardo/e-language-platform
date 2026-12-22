import { createParentModule } from "@/modules/parents/infrastructure/parent-module";

export async function getParentLearners(guardianUserId: string) {
  const { getParentStudentFeedback } = createParentModule();
  return getParentStudentFeedback.execute(guardianUserId);
}

export function selectParentLearner<T extends { id: string }>(
  learners: T[],
  requestedStudentId?: string,
): T | null {
  if (learners.length === 0) return null;
  return learners.find((learner) => learner.id === requestedStudentId) ?? learners[0];
}
