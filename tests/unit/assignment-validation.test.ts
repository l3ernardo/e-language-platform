import { describe, expect, it } from "vitest";

import {
  assignmentCalendarDateSchema,
  completeResourceSchema,
  createAssignmentSchema,
  revokeAssignmentSchema,
  startAssignmentSchema,
  updateAssignmentMetadataSchema,
} from "@/lib/validations/assignment.schema";

const assignmentId =
  "550e8400-e29b-41d4-a716-446655440001";
const studentId =
  "550e8400-e29b-41d4-a716-446655440002";
const capsuleId =
  "550e8400-e29b-41d4-a716-446655440003";
const versionId =
  "550e8400-e29b-41d4-a716-446655440004";

describe("assignment validation", () => {
  it("accepts a valid create assignment input", () => {
    expect(
      createAssignmentSchema.safeParse({
        studentId,
        capsuleId,
        confirmedVersionId: versionId,
        expectedCapsuleRevision: 2,
        instructions: "Read before the lesson.",
        dueDate: "2026-12-31",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid identifiers", () => {
    expect(
      createAssignmentSchema.safeParse({
        studentId: "invalid",
        capsuleId,
        confirmedVersionId: versionId,
        expectedCapsuleRevision: 0,
      }).success,
    ).toBe(false);
  });

  it("rejects instructions over 5000 characters", () => {
    expect(
      createAssignmentSchema.safeParse({
        studentId,
        capsuleId,
        confirmedVersionId: versionId,
        expectedCapsuleRevision: 0,
        instructions: "a".repeat(5001),
      }).success,
    ).toBe(false);
  });

  it.each([
    "2026-02-29",
    "2026-04-31",
    "2026-13-01",
  ])("rejects invalid date %s", (dueDate) => {
    expect(
      assignmentCalendarDateSchema.safeParse(
        dueDate,
      ).success,
    ).toBe(false);
  });

  it("accepts a real calendar date", () => {
    expect(
      assignmentCalendarDateSchema.safeParse(
        "2028-02-29",
      ).success,
    ).toBe(true);
  });

  it("rejects unexpected fields", () => {
    expect(
      createAssignmentSchema.safeParse({
        studentId,
        capsuleId,
        confirmedVersionId: versionId,
        expectedCapsuleRevision: 0,
        progressStatus: "COMPLETED",
      }).success,
    ).toBe(false);
  });

  it("validates update, revoke, start and completion contracts", () => {
    expect(
      updateAssignmentMetadataSchema.safeParse({
        assignmentId,
        revision: 0,
        instructions: null,
        dueDate: null,
      }).success,
    ).toBe(true);
    expect(
      revokeAssignmentSchema.safeParse({
        assignmentId,
        revision: 0,
      }).success,
    ).toBe(true);
    expect(
      startAssignmentSchema.safeParse({
        assignmentId,
      }).success,
    ).toBe(true);
    expect(
      completeResourceSchema.safeParse({
        assignmentId,
        resourceId: versionId,
      }).success,
    ).toBe(true);
  });
});
