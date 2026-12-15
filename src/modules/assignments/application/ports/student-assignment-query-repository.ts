export type LearningCycleStage = "EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE";

export type StudentAssignmentListSnapshot = {
  id: string;
  capsuleVersionId: string;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  capsuleVersion: {
    title: string;
    description: string | null;
    learningCycleStages: LearningCycleStage[];
    resources: { id: string }[];
  };
  completions: {
    resourceId: string;
    completedAt: Date;
  }[];
};


export type StudentAssignmentDetailSnapshot = {
  id: string;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  resources: { id: string }[];
  completions: { resourceId: string; completedAt: Date }[];
};

export interface StudentAssignmentQueryRepository {
  findForCurrentStudent(authenticatedUserId: string): Promise<StudentAssignmentListSnapshot[]>;
  findByIdForCurrentStudent(authenticatedUserId: string, assignmentId: string): Promise<StudentAssignmentDetailSnapshot>;
}
