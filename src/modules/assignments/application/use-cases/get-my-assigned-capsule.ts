import { isAssignedHtmlResource } from "./is-assigned-html-resource";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type {
  AssignmentResourceDto,
  StudentAssignedCapsuleDto,
} from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";

function isSafeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.username === "" && url.password === "" && url.port === "";
  } catch {
    return false;
  }
}

export class GetMyAssignedCapsule {
  constructor(private readonly repository: StudentAssignmentQueryRepository, private readonly allowInteractiveHtml = false) {}

  async execute(authenticatedUserId: string, assignmentId: string): Promise<StudentAssignedCapsuleDto> {
    const assignment = await this.repository.findContentForCurrentStudent(authenticatedUserId, assignmentId);

    if (assignment.status !== "ACTIVE") {
      throw new AssignmentServiceError("INVALID_STATUS", "Revoked assignments do not expose content.");
    }
    if (assignment.capsuleVersion.status !== "PUBLISHED") {
      throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "The assigned capsule is unavailable.");
    }

    const hasStarted = assignment.startedAt !== null;
    const resources: AssignmentResourceDto[] = [];

    for (const resource of assignment.capsuleVersion.resources) {
      if (resource.source === "FILE") {
        if (this.allowInteractiveHtml && isAssignedHtmlResource(assignment, resource)) {
          resources.push({ id: resource.id, title: resource.title, description: resource.description, type: "INTERACTIVE_HTML", position: resource.position, text: null, url: null });
        }
        continue;
      }

      if (resource.source === "NATIVE" && resource.type === "TEXT" && resource.text && resource.assetId === null) {
        resources.push({
          id: resource.id,
          title: resource.title,
          description: resource.description,
          type: "TEXT",
          position: resource.position,
          text: hasStarted ? resource.text : null,
          url: null,
        });
        continue;
      }

      if (
        resource.source === "EXTERNAL" &&
        (resource.type === "EXTERNAL_VIDEO" || resource.type === "EXTERNAL_ACTIVITY" || resource.type === "PRESENTATION") &&
        resource.url &&
        isSafeExternalUrl(resource.url)
      ) {
        resources.push({
          id: resource.id,
          title: resource.title,
          description: resource.description,
          type: resource.type,
          position: resource.position,
          text: null,
          url: hasStarted ? resource.url : null,
        });
      }
    }

    return {
      capsuleId: assignment.capsuleVersion.capsuleId,
      capsuleVersionId: assignment.capsuleVersion.id,
      title: assignment.capsuleVersion.title,
      description: assignment.capsuleVersion.description,
      versionNumber: assignment.capsuleVersion.versionNumber,
      resources,
    };
  }
}
