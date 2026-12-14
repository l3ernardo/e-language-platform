export type TeacherAssignmentRevocationSnapshot = {
  id: string;
  assignedByTeacherId: string;
  studentTeacherId: string | null;
  status: "ACTIVE" | "REVOKED";
  revision: number;
  revokedAt: Date | null;
};

export type RevokeStudentAssignmentRecord = {
  status: "REVOKED";
  revokedAt: Date;
  revision: number;
};

export interface RevokeAssignmentTransaction {
  lockAssignment(assignmentId: string): Promise<void>;
  findAssignment(
    assignmentId: string,
  ): Promise<TeacherAssignmentRevocationSnapshot | null>;
  revokeAssignment(
    assignmentId: string,
    data: RevokeStudentAssignmentRecord,
  ): Promise<{ id: string; revokedAt: Date | null }>;
}

export interface RevokeAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: RevokeAssignmentTransaction) => Promise<T>,
  ): Promise<T>;
}
