import type { AssignmentResource } from "@/modules/assignments/domain/assignment-types";

export type AssignableCapsuleVersionSnapshot = {
  id: string;
  versionNumber: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  title: string;
  metadata: unknown;
  resources: AssignmentResource[];
};

export type AssignableCapsuleSnapshot = {
  id: string;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  revision: number;
  versions: AssignableCapsuleVersionSnapshot[];
};

export interface ListAssignableCapsulesRepository {
  findTeacherCapsules(teacherId: string): Promise<AssignableCapsuleSnapshot[]>;
}
