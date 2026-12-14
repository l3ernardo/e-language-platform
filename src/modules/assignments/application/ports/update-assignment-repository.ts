export type TeacherAssignmentMetadataSnapshot = {
  id: string;
  status: "ACTIVE" | "REVOKED";
  revision: number;
  studentTeacherId: string | null;
};

export type UpdateStudentAssignmentMetadataRecord = {
  instructions?: string | null;
  dueDate?: Date | null;
  revision: number;
};

export interface UpdateAssignmentMetadataTransaction {
  lockAssignment(assignmentId: string): Promise<void>;
  findTeacherAssignment(
    assignmentId: string,
    teacherId: string,
  ): Promise<TeacherAssignmentMetadataSnapshot | null>;
  updateAssignment(
    assignmentId: string,
    data: UpdateStudentAssignmentMetadataRecord,
  ): Promise<{ id: string; revision: number }>;
}

export interface UpdateAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: UpdateAssignmentMetadataTransaction) => Promise<T>,
  ): Promise<T>;
}
