import { describe, expect, it, vi } from "vitest";
import { GetMyAssignedCapsule } from "@/modules/assignments/application/use-cases/get-my-assigned-capsule";
import { GetMyAuthorizedResource } from "@/modules/assignments/application/use-cases/get-my-authorized-resource";
import type { StudentAssignmentContentSnapshot, StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";

const snapshot: StudentAssignmentContentSnapshot = {
  status: "ACTIVE", startedAt: new Date(), assignedByTeacherId: "teacher",
  capsuleOwner: { ownerType: "TEACHER", ownerId: "teacher" },
  capsuleVersion: { id: "version", capsuleId: "block", status: "PUBLISHED", versionNumber: 1, title: "Block", description: null, resources: [
    { id: "html", title: "Interactive lesson", description: null, type: "INTERACTIVE_HTML", source: "FILE", position: 0, text: null, url: null, assetId: "private-asset" },
  ] },
};
function repository(value = snapshot): StudentAssignmentQueryRepository {
  return { findForCurrentStudent: vi.fn(), findByIdForCurrentStudent: vi.fn(), findContentForCurrentStudent: vi.fn().mockResolvedValue(value) };
}
describe("student HTML presentation", () => {
  it("does not expose HTML when disabled", async () => {
    expect((await new GetMyAssignedCapsule(repository()).execute("student", "assignment")).resources).toEqual([]);
    await expect(new GetMyAuthorizedResource(repository()).execute("student", "assignment", "html")).rejects.toMatchObject({ code: "RESOURCE_UNAVAILABLE" });
  });
  it("lists only safe metadata before start", async () => {
    const repo = repository({ ...snapshot, startedAt: null });
    expect((await new GetMyAssignedCapsule(repo, true).execute("student", "assignment")).resources).toEqual([
      { id: "html", title: "Interactive lesson", description: null, type: "INTERACTIVE_HTML", position: 0, text: null, url: null },
    ]);
    await expect(new GetMyAuthorizedResource(repo, true).execute("student", "assignment", "html")).rejects.toMatchObject({ code: "INVALID_STATUS" });
  });
  it("returns authorized resource metadata without private asset identifier", async () => {
    expect(await new GetMyAuthorizedResource(repository(), true).execute("student", "assignment", "html")).toEqual(
      { id: "html", title: "Interactive lesson", description: null, type: "INTERACTIVE_HTML", position: 0, text: null, url: null },
    );
  });
  it("rejects mismatched ownership", async () => {
    const repo = repository({ ...snapshot, capsuleOwner: { ownerType: "TEACHER", ownerId: "other" } });
    expect((await new GetMyAssignedCapsule(repo, true).execute("student", "assignment")).resources).toEqual([]);
    await expect(new GetMyAuthorizedResource(repo, true).execute("student", "assignment", "html")).rejects.toMatchObject({ code: "RESOURCE_UNAVAILABLE" });
  });
});
