import { describe, expect, it, vi } from "vitest";
import { authorizeAssignedHtml } from "@/modules/assignments/application/use-cases/authorize-assigned-html";
import type { StudentAssignmentContentSnapshot, StudentAssignmentQueryRepository } from "@/modules/assignments/application/ports/student-assignment-query-repository";
import { isStudentHtmlDevelopmentEnabled } from "@/lib/assignments/student-html-development";

const resource = { id: "resource", title: "HTML", description: null, type: "INTERACTIVE_HTML", source: "FILE", position: 0, text: null, url: null, assetId: "asset" };
const snapshot: StudentAssignmentContentSnapshot = { status: "ACTIVE", startedAt: new Date(), assignedByTeacherId: "teacher", capsuleOwner: { ownerType: "TEACHER", ownerId: "teacher" }, capsuleVersion: { id: "version", capsuleId: "block", status: "PUBLISHED", versionNumber: 1, title: "Block", description: null, resources: [resource] } };
function repository(value: StudentAssignmentContentSnapshot): StudentAssignmentQueryRepository {
  return { findForCurrentStudent: vi.fn(), findByIdForCurrentStudent: vi.fn(), findContentForCurrentStudent: vi.fn().mockResolvedValue(value) };
}
describe("assigned HTML authorization", () => {
  it("resolves only the resource pinned to the authenticated student's assignment", async () => {
    const repo = repository(snapshot);
    await expect(authorizeAssignedHtml(repo, "student", "assignment", "resource")).resolves.toEqual({ assetId: "asset", teacherId: "teacher" });
    expect(repo.findContentForCurrentStudent).toHaveBeenCalledWith("student", "assignment");
  });
  it.each([
    { ...snapshot, status: "REVOKED" as const },
    { ...snapshot, startedAt: null },
    { ...snapshot, capsuleOwner: { ownerType: "TEACHER", ownerId: "other" } },
    { ...snapshot, capsuleVersion: { ...snapshot.capsuleVersion, status: "DRAFT" } },
    { ...snapshot, capsuleVersion: { ...snapshot.capsuleVersion, resources: [] } },
    { ...snapshot, capsuleVersion: { ...snapshot.capsuleVersion, resources: [{ ...resource, assetId: null }] } },
    { ...snapshot, capsuleVersion: { ...snapshot.capsuleVersion, resources: [{ ...resource, type: "DOCUMENT" }] } },
  ])("rejects unauthorized or incompatible snapshots", async (value) => {
    await expect(authorizeAssignedHtml(repository(value), "student", "assignment", "resource")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("rejects a resource from another version", async () => {
    await expect(authorizeAssignedHtml(repository(snapshot), "student", "assignment", "other")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("requires explicit local development opt-in", () => {
    const env = { NODE_ENV: "development", CONTENT_ASSET_DEV_UPLOADS: "true", CONTENT_STORAGE_PROVIDER: "local" };
    expect(isStudentHtmlDevelopmentEnabled(env)).toBe(false);
    expect(isStudentHtmlDevelopmentEnabled({ ...env, CONTENT_STUDENT_HTML_DEV: "true" })).toBe(true);
    expect(isStudentHtmlDevelopmentEnabled({ ...env, NODE_ENV: "production", CONTENT_STUDENT_HTML_DEV: "true" })).toBe(false);
  });
});
