"use server";

import { revalidatePath } from "next/cache";

import { completeMyResource } from "@/lib/assignments/complete-my-resource";
import { startMyAssignment } from "@/lib/assignments/start-my-assignment";

export type LearningActionState = {
  success: boolean;
  message: string;
};

export async function startLearningAction(
  _previousState: LearningActionState,
  formData: FormData,
): Promise<LearningActionState> {
  const assignmentId =
    formData.get("assignmentId");

  const result =
    await startMyAssignment({
      assignmentId:
        typeof assignmentId === "string"
          ? assignmentId
          : "",
    });

  revalidatePath("/student/materials");
  revalidatePath(
    typeof assignmentId === "string"
      ? `/student/materials/${assignmentId}`
      : "/student/materials",
  );

  return result.success
    ? {
        success: true,
        message: "Learning started.",
      }
    : {
        success: false,
        message: result.message,
      };
}

export async function completeResourceAction(
  _previousState: LearningActionState,
  formData: FormData,
): Promise<LearningActionState> {
  const assignmentId =
    formData.get("assignmentId");
  const resourceId =
    formData.get("resourceId");

  const input = {
    assignmentId:
      typeof assignmentId === "string"
        ? assignmentId
        : "",
    resourceId:
      typeof resourceId === "string"
        ? resourceId
        : "",
  };

  const result =
    await completeMyResource(input);

  revalidatePath("/student/materials");
  revalidatePath(
    typeof assignmentId === "string"
      ? `/student/materials/${assignmentId}`
      : "/student/materials",
  );
  revalidatePath(
    typeof assignmentId === "string" &&
      typeof resourceId === "string"
      ? `/student/materials/${assignmentId}/resources/${resourceId}`
      : "/student/materials",
  );

  return result.success
    ? {
        success: true,
        message:
          result.data.completionPercentage ===
          100
            ? "Assignment completed."
            : "Resource completed.",
      }
    : {
        success: false,
        message: result.message,
      };
}
