import type { AssignmentResource } from "@/modules/assignments/domain/assignment-types";

export type AssignableStudentSnapshot = {
  id: string;
  teacherId: string | null;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
};

export type PublishedCapsuleVersionSnapshot = {
  id: string;
  capsuleId: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  resources: AssignmentResource[];
};

export type TeacherOwnedCapsuleSnapshot = {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  revision: number;
  ownerType: "TEACHER" | "SCHOOL";
  ownerId: string;
  versions: PublishedCapsuleVersionSnapshot[];
};

export type CreateStudentAssignmentRecord = {
  studentId: string;
  assignedByTeacherId: string;
  capsuleVersionId: string;
  instructions: string | null;
  dueDate: Date | null;
};

export interface CreateStudentAssignmentTransaction {
  lockStudent(studentId: string): Promise<boolean>;
  findStudent(studentId: string): Promise<AssignableStudentSnapshot | null>;
  lockCapsule(capsuleId: string): Promise<void>;
  findTeacherOwnedCapsule(capsuleId: string, teacherId: string): Promise<TeacherOwnedCapsuleSnapshot | null>;
  createAssignment(record: CreateStudentAssignmentRecord): Promise<{ id: string }>;
}

export interface CreateStudentAssignmentRepository {
  withTeacherTransaction<T>(
    teacherId: string,
    operation: (transaction: CreateStudentAssignmentTransaction) => Promise<T>,
  ): Promise<T>;
}
