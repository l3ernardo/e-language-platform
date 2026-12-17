export type StudentProgressResourceSnapshot = {
  id: string;
  type: "TEXT" | "DOCUMENT" | "IMAGE" | "AUDIO" | "EXTERNAL_VIDEO" | "EXTERNAL_ACTIVITY" | "PRESENTATION" | "INTERACTIVE_HTML";
  source: "NATIVE" | "FILE" | "EXTERNAL";
  text: string | null;
  url: string | null;
  position: number;
};

export type StudentProgressCompletionSnapshot = {
  resourceId: string;
  completedAt: Date;
};

export type StudentAssignmentProgressSnapshot = {
  id: string;
  status: "ACTIVE" | "REVOKED";
  startedAt: Date | null;
  capsuleVersionId: string;
  capsuleVersion: {
    status: string;
    resources: StudentProgressResourceSnapshot[];
  };
  completions: StudentProgressCompletionSnapshot[];
};

export interface StudentAssignmentProgressTransaction {
  findProgressContext(assignmentId: string): Promise<StudentAssignmentProgressSnapshot>;
  setStartedAt(assignmentId: string, startedAt: Date): Promise<Date>;
  findCompletion(assignmentId: string, resourceId: string): Promise<StudentProgressCompletionSnapshot | null>;
  createCompletion(assignmentId: string, resourceId: string, capsuleVersionId: string): Promise<StudentProgressCompletionSnapshot>;
}

export interface StudentAssignmentProgressRepository {
  withStudentTransaction<T>(
    authenticatedUserId: string,
    operation: (transaction: StudentAssignmentProgressTransaction) => Promise<T>,
  ): Promise<T>;
}
