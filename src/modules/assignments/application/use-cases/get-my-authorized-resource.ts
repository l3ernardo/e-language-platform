import { isAssignedHtmlResource } from "./is-assigned-html-resource";
import { AssignmentServiceError } from "@/modules/assignments/application/assignment-errors";
import type { AssignmentResourceDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";

function isSafeExternalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.username === "" && url.password === "" && url.port === "";
  } catch {
    return false;
  }
}

export class GetMyAuthorizedResource {
  constructor(private readonly repository: StudentAssignmentQueryRepository, private readonly allowInteractiveHtml = false) {}

  async execute(authenticatedUserId: string, assignmentId: string, resourceId: string): Promise<AssignmentResourceDto> {
    const assignment = await this.repository.findContentForCurrentStudent(authenticatedUserId, assignmentId);

    if (assignment.status !== "ACTIVE") {
      throw new AssignmentServiceError("INVALID_STATUS", "Revoked assignments do not expose content.");
    }
    if (assignment.startedAt === null) {
      throw new AssignmentServiceError("INVALID_STATUS", "Start the assignment before opening resources.");
    }
    if (assignment.capsuleVersion.status !== "PUBLISHED") {
      throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "The assigned capsule is unavailable.");
    }

    const resource = assignment.capsuleVersion.resources.find((item) => item.id === resourceId);
    if (!resource) {
      throw new AssignmentServiceError("NOT_FOUND", "The requested resource was not found.");
    }
    if (resource.source === "FILE") {
      if (this.allowInteractiveHtml && isAssignedHtmlResource(assignment, resource)) {
        return { id: resource.id, title: resource.title, description: resource.description, type: "INTERACTIVE_HTML", position: resource.position, text: null, url: null };
      }
      throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "Managed file resources are unavailable.");
    }

    if (resource.source === "NATIVE" && resource.type === "TEXT" && resource.text && resource.assetId === null) {
      return {
        id: resource.id,
        title: resource.title,
        description: resource.description,
        type: "TEXT",
        position: resource.position,
        text: resource.text,
        url: null,
      };
    }

    if (
      resource.source === "EXTERNAL" &&
      resource.url &&
      (resource.type === "EXTERNAL_VIDEO" || resource.type === "EXTERNAL_ACTIVITY" || resource.type === "PRESENTATION") &&
      isSafeExternalUrl(resource.url)
    ) {
      return {
        id: resource.id,
        title: resource.title,
        description: resource.description,
        type: resource.type,
        position: resource.position,
        text: null,
        url: resource.url,
      };
    }

    throw new AssignmentServiceError("RESOURCE_UNAVAILABLE", "The requested resource is unavailable.");
  }
}
