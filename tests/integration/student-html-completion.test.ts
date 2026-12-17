import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createContentTestDatabase } from "../helpers/content-test-database";

config({ path: ".env.test.local", override: false });

const context = vi.hoisted(() => ({
  db: null as PrismaClient | null,
  userId: "",
  role: "STUDENT",
  authenticated: true,
  enabled: true,
}));
vi.mock("@/lib/prisma", () => ({ get prisma() { return context.db; } }));
vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUserState: async () => context.authenticated ? { status: "authenticated", user: { id: context.userId, role: context.role } } : { status: "unauthenticated" },
  getCurrentUser: async () => context.authenticated ? { id: context.userId, role: context.role } : null,
}));
vi.mock("@/lib/assignments/student-html-development", () => ({
  isStudentHtmlDevelopmentEnabled: () => context.enabled,
}));

import { POST } from "@/app/api/student/learning-sessions/route";

const enabled = process.env.RUN_CONTENT_DB_TESTS === "true";
const endpoint = "http://localhost:3000/api/student/learning-sessions";
type Scope = { assignmentId: string; resourceId: string; sessionId: string };
const db = () => context.db!;

function request(operation: string, scope: Scope, origin = "http://localhost:3000") {
  return POST(new Request(endpoint, {
    method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({ operation, ...scope }),
  }));
}

async function accepted(operation: string, scope: Scope) {
  const result = await request(operation, scope);
  expect(result.status).toBe(200);
  expect(result.headers.get("cache-control")).toBe("private, no-store");
  return result.json();
}

// Committed fixtures are deliberately unique and retained in the dedicated
// test DB: existing assignment/completion history triggers forbid deletion.
async function fixture(started = true) {
  const result = await db().$transaction(async tx => {
    const teacherId = randomUUID();
    const userId = randomUUID();
    await tx.user.create({ data: { id: teacherId, name: "HTML teacher", email: teacherId + "@example.invalid", role: "TEACHER" } });
    await tx.user.create({ data: { id: userId, name: "HTML student", email: userId + "@example.invalid", role: "STUDENT" } });
    const student = await tx.student.create({ data: { name: "HTML student", userId, teacherId, status: "ACTIVE" } });
    const capsule = await tx.learningCapsule.create({ data: { ownerType: "TEACHER", ownerId: teacherId, authorId: teacherId, status: "PUBLISHED" } });
    const version = await tx.capsuleVersion.create({ data: { capsuleId: capsule.id, title: "HTML completion fixture", versionNumber: 1, status: "DRAFT", metadata: {} } });
    const asset = await tx.managedAsset.create({ data: {
      ownerType: "TEACHER", ownerId: teacherId, authorId: teacherId, storageProvider: "local",
      storageKey: "private/" + randomUUID(), originalFilename: "fixture.html", resourceType: "INTERACTIVE_HTML",
      contentType: "text/html", sizeBytes: 64, checksumSha256: "a".repeat(64), status: "READY",
    } });
    const resource = await tx.learningResource.create({ data: {
      capsuleVersionId: version.id, title: "HTML activity", type: "INTERACTIVE_HTML", source: "FILE", assetId: asset.id, position: 0,
    } });
    await tx.capsuleVersion.update({ where: { id: version.id }, data: { status: "PUBLISHED", publishedAt: new Date() } });
    const assignment = await tx.studentCapsuleAssignment.create({ data: {
      studentId: student.id, assignedByTeacherId: teacherId, capsuleVersionId: version.id,
      startedAt: started ? new Date() : null,
    } });
    return { teacherId, userId, studentId: student.id, versionId: version.id, assignmentId: assignment.id, resourceId: resource.id, sessionId: randomUUID() };
  });
  context.userId = result.userId;
  return result;
}

function scopeOf(f: Scope): Scope {
  return { assignmentId: f.assignmentId, resourceId: f.resourceId, sessionId: f.sessionId };
}
function completion(f: Scope) {
  return db().studentResourceCompletion.findUnique({ where: { assignmentId_resourceId: { assignmentId: f.assignmentId, resourceId: f.resourceId } } });
}

describe.skipIf(!enabled)("Student HTML completion (real PostgreSQL + route handler)", () => {
  beforeAll(async () => { context.db = createContentTestDatabase(); await db().$connect(); });
  afterAll(async () => { await context.db?.$disconnect(); });

  it("persists once and preserves the original timestamp on replay and review", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    expect(await accepted("start", scope)).toMatchObject({ data: { active: true } });
    expect(await completion(f)).toBeNull();
    expect(await accepted("complete", scope)).toMatchObject({ data: { completed: true } });
    const first = await completion(f);
    expect(first).toMatchObject({ capsuleVersionId: f.versionId, completedAt: expect.any(Date) });
    await accepted("complete", scope);
    await accepted("end", scope);
    expect(await accepted("complete", scope)).toMatchObject({ data: { active: false, completed: true } });
    const review = { ...scope, sessionId: randomUUID() };
    await accepted("start", review);
    await accepted("complete", review);
    expect(await completion(f)).toEqual(first);
    expect(await db().studentResourceCompletion.count({ where: { assignmentId: f.assignmentId } })).toBe(1);
  });

  it("acknowledges concurrent same-resource completion from two sessions without duplicates", async () => {
    const f = await fixture();
    const a = scopeOf(f);
    const b = { ...a, sessionId: randomUUID() };
    await accepted("start", a);
    await accepted("start", b);
    const responses = await Promise.all([request("complete", a), request("complete", b)]);
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ data: { completed: true } });
    }
    expect(await db().studentResourceCompletion.count({ where: { assignmentId: f.assignmentId } })).toBe(1);
  }, 30000);

  it("rejects missing sessions, mismatched resources and unstarted assignments", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    expect((await request("complete", scope)).status).toBe(404);
    await accepted("start", scope);
    expect((await request("complete", { ...scope, resourceId: randomUUID() })).status).toBe(404);
    expect(await completion(f)).toBeNull();
    const unstarted = await fixture(false);
    expect((await request("start", scopeOf(unstarted))).status).toBe(404);
    expect(await completion(unstarted)).toBeNull();
  });

  it("rejects a new completion from a closed or expired session", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    await accepted("start", scope);
    await accepted("end", scope);
    expect((await request("complete", scope)).status).toBe(409);
    const expired = { ...scope, sessionId: randomUUID() };
    await accepted("start", expired);
    const old = new Date(Date.now() - 360000);
    await db().studentLearningSession.update({ where: { id: expired.sessionId }, data: { startedAt: old, lastSeenAt: old } });
    expect((await request("complete", expired)).status).toBe(409);
    expect(await completion(f)).toBeNull();
    expect(await accepted("heartbeat", expired)).toMatchObject({ data: { active: false } });
    expect(await db().studentLearningSession.findUnique({ where: { id: expired.sessionId } })).toMatchObject({ endedAt: old, endReason: "EXPIRED" });
  });

  it("denies cross-student and revoked assignment completion", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    await accepted("start", scope);
    const other = await fixture();
    expect((await request("complete", scope)).status).toBe(404);
    expect(await completion(f)).toBeNull();
    expect(await completion(other)).toBeNull();
    context.userId = f.userId;
    await db().studentCapsuleAssignment.update({ where: { id: f.assignmentId }, data: { status: "REVOKED", revokedAt: new Date() } });
    expect((await request("complete", scope)).status).toBe(404);
    expect(await completion(f)).toBeNull();
  });

  it("rejects wrong origin, invalid input, disabled feature and unauthenticated/non-student callers", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    await accepted("start", scope);
    expect((await request("complete", scope, "https://example.invalid")).status).toBe(403);
    expect((await request("complete", { ...scope, sessionId: "invalid" })).status).toBe(400);
    try {
      context.enabled = false;
      expect((await request("complete", scope)).status).toBe(403);
      context.enabled = true;
      context.authenticated = false;
      expect((await request("complete", scope)).status).toBe(403);
      context.authenticated = true;
      context.role = "TEACHER";
      expect((await request("complete", scope)).status).toBe(403);
    } finally { context.enabled = true; context.authenticated = true; context.role = "STUDENT"; }
    expect(await completion(f)).toBeNull();
  });

  it("denies inactive student and suspended teacher", async () => {
    const f = await fixture();
    const scope = scopeOf(f);
    await accepted("start", scope);
    await db().student.update({ where: { id: f.studentId }, data: { status: "INACTIVE" } });
    expect((await request("complete", scope)).status).toBe(403);
    await db().student.update({ where: { id: f.studentId }, data: { status: "ACTIVE" } });
    await db().user.update({ where: { id: f.teacherId }, data: { banned: true, banExpires: null } });
    expect((await request("complete", scope)).status).toBe(403);
    expect(await completion(f)).toBeNull();
  });
});
