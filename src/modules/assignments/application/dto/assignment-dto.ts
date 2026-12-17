import type {
  LearningProgressState,
} from "@/modules/assignments/domain/assignment-types";

export type AssignmentProgressDto = {
  state: LearningProgressState;
  requiredResourceCount: number;
  completedResourceCount: number;
  completionPercentage: number;
  startedAt: Date | null;
  completedAt: Date | null;
  completedResourceIds: string[];
};

export type AssignmentResourceDto = {
  id: string;
  title: string;
  description: string | null;
  type: "TEXT" | "EXTERNAL_VIDEO" | "EXTERNAL_ACTIVITY" | "PRESENTATION" | "INTERACTIVE_HTML";
  position: number;
  text: string | null;
  url: string | null;
};

export type AssignmentResourceProgressDto = {
  id: string;
  title: string;
  position: number;
  completedAt: Date | null;
};

export type StudentAssignedCapsuleDto = {
  capsuleId: string;
  capsuleVersionId: string;
  title: string;
  description: string | null;
  versionNumber: number;
  resources: AssignmentResourceDto[];
};

export type StudentAssignmentDetailDto = {
  id: string;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  progress: AssignmentProgressDto;
};

export type StudentAssignmentListItemDto = {
  id: string;
  capsuleVersionId: string;
  capsuleTitle: string;
  capsuleDescription: string | null;
  learningCycleStages: ("EXPLORE" | "CONNECT" | "REFLECT" | "PRACTISE")[];
  resourceCount: number;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  progress: AssignmentProgressDto;
};

export type TeacherAssignmentDto = {
  id: string;
  studentId: string;
  studentName: string;
  capsuleId: string;
  capsuleVersionId: string;
  capsuleVersionNumber: number;
  capsuleTitle: string;
  status: "ACTIVE" | "REVOKED";
  instructions: string | null;
  dueDate: Date | null;
  assignedAt: Date;
  revokedAt: Date | null;
  startedAt: Date | null;
  revision: number;
  learningCycleStages: (
    | "EXPLORE"
    | "CONNECT"
    | "REFLECT"
    | "PRACTISE"
  )[];
  progress: AssignmentProgressDto;
  resourceProgress: AssignmentResourceProgressDto[];
};

export type AssignableCapsuleDto = {
  capsuleId: string;
  title: string;
  capsuleVersionId: string | null;
  versionNumber: number | null;
  capsuleRevision: number;
  metadata: unknown;
  resourceCount: number;
  eligible: boolean;
  rejectionReason:
    | "NONE"
    | "NOT_PUBLISHED"
    | "ARCHIVED"
    | "EMPTY"
    | "UNSUPPORTED_RESOURCE"
    | null;
};
