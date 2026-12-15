export type TeacherAssignmentSnapshot = {
  id: string;
  studentId: string;
  capsuleVersionId: string;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  student: {
    name: string;
  };
  capsuleVersion: {
    id: string;
    capsuleId: string;
    versionNumber: number;
    title: string;
    learningCycleStages: ("EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE")[];
    resources: {
      id: string;
      title: string;
      position: number;
    }[];
  };
  completions: {
    resourceId: string;
    completedAt: Date;
  }[];
};

export interface TeacherAssignmentQueryRepository {
  findForStudent(teacherId: string, studentId: string): Promise<TeacherAssignmentSnapshot[]>;
  findById(teacherId: string, assignmentId: string): Promise<TeacherAssignmentSnapshot | null>;
}
