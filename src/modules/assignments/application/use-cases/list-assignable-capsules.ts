import type { AssignableCapsuleDto } from "@/modules/assignments/application/dto/assignment-dto";
import type { ListAssignableCapsulesRepository } from "@/modules/assignments/application/ports/list-assignable-capsules-repository";
import { isSupportedAssignmentResource } from "@/modules/assignments/domain/assignment-policy";

export class ListAssignableCapsules {
  constructor(private readonly repository: ListAssignableCapsulesRepository, private readonly allowInteractiveHtml = false) {}

  async execute(teacherId: string): Promise<AssignableCapsuleDto[]> {
    const capsules = await this.repository.findTeacherCapsules(teacherId);

    return capsules.map((capsule) => {
      const latestPublished = capsule.versions.find(
        (version) => version.status === "PUBLISHED",
      ) ?? null;

      let rejectionReason: AssignableCapsuleDto["rejectionReason"] = "NOT_PUBLISHED";

      if (capsule.status === "ARCHIVED") {
        rejectionReason = "ARCHIVED";
      } else if (capsule.status !== "PUBLISHED" || !latestPublished) {
        rejectionReason = "NOT_PUBLISHED";
      } else if (latestPublished.resources.length === 0) {
        rejectionReason = "EMPTY";
      } else if (!latestPublished.resources.every((resource) => isSupportedAssignmentResource(resource, { allowInteractiveHtml: this.allowInteractiveHtml, teacherId }))) {
        rejectionReason = "UNSUPPORTED_RESOURCE";
      } else {
        rejectionReason = "NONE";
      }

      return {
        capsuleId: capsule.id,
        title: latestPublished?.title ?? capsule.versions[0]?.title ?? "",
        capsuleVersionId: latestPublished?.id ?? null,
        versionNumber: latestPublished?.versionNumber ?? null,
        capsuleRevision: capsule.revision,
        metadata: latestPublished?.metadata ?? {},
        resourceCount: latestPublished?.resources.length ?? 0,
        eligible: rejectionReason === "NONE",
        rejectionReason,
      };
    });
  }
}
