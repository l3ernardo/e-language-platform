import { describe, expect, it } from "vitest";

import {
  AssignmentServiceError,
} from "@/modules/assignments/application/assignment-errors";

import {
  normalizeAssignmentError,
} from "@/modules/assignments/infrastructure/persistence/prisma-assignment-error-mapper";

describe("assignment structured errors", () => {
  it("preserves stable service error codes", () => {
    expect(
      normalizeAssignmentError(
        new AssignmentServiceError(
          "STALE_VERSION",
          "Refresh.",
        ),
      ),
    ).toEqual({
      success: false,
      code: "STALE_VERSION",
      message: "Refresh.",
    });
  });

  it("maps database uniqueness conflicts", () => {
    expect(
      normalizeAssignmentError({
        code: "P2002",
      }).success,
    ).toBe(false);
  });

  it("maps database not-found conflicts", () => {
    expect(
      normalizeAssignmentError({
        code: "P2025",
      }),
    ).toMatchObject({
      success: false,
      code: "NOT_FOUND",
    });
  });

  it("does not expose unexpected infrastructure errors", () => {
    expect(
      normalizeAssignmentError(
        new Error("database password"),
      ),
    ).toMatchObject({
      success: false,
      code: "INTERNAL_ERROR",
    });
  });
});
