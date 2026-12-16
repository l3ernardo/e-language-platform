import { describe, expect, it } from "vitest";

import {
  studentStatusTransitionSchema,
} from "@/lib/validations/student-status.schema";

const expectedUpdatedAt =
  "2026-12-08T12:00:00.000Z";

const archiveInput = {
  expectedStatus: "ACTIVE",
  expectedUpdatedAt,
  status: "ARCHIVED",
  reason: "TEMPORARY_PAUSE",
  observation: "Temporary absence.",
  expectedReturnDate: "2027-02-01",
};

const activationInput = {
  expectedStatus: "INACTIVE",
  expectedUpdatedAt,
  status: "ACTIVE",
  reason: "PAYMENT_CONFIRMED",
  activationConfirmed: true,
};

describe("Student status transition validation", () => {
  it("accepts valid archival", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse(archiveInput)
        .success,
    ).toBe(true);
  });

  it("allows archival without a return date", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          expectedReturnDate: null,
        }).success,
    ).toBe(true);
  });

  it("requires a reason", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          reason: undefined,
        }).success,
    ).toBe(false);
  });

  it("rejects an unsupported reason", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          reason: "UNKNOWN",
        }).success,
    ).toBe(false);
  });

  it("rejects mismatched status and reason", () => {
    const result =
      studentStatusTransitionSchema.safeParse({
        ...archiveInput,
        reason: "PAYMENT_CONFIRMED",
      });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["reason"],
          }),
        ]),
      );
    }
  });

  it("rejects unchanged academic status", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          expectedStatus: "ARCHIVED",
        }).success,
    ).toBe(false);
  });

  it("rejects invalid calendar dates", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          expectedReturnDate: "2027-02-30",
        }).success,
    ).toBe(false);
  });

  it("rejects return dates for withdrawn students", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          reason: "WITHDRAWN",
        }).success,
    ).toBe(false);
  });

  it("rejects excessive observation length", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          observation: "a".repeat(2001),
        }).success,
    ).toBe(false);
  });

  it("accepts valid deactivation", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          expectedStatus: "ACTIVE",
          expectedUpdatedAt,
          status: "INACTIVE",
          reason: "OVERDUE_PAYMENT",
        }).success,
    ).toBe(true);
  });

  it("requires explicit activation confirmation", () => {
    const result =
      studentStatusTransitionSchema.safeParse({
        ...activationInput,
        activationConfirmed: undefined,
      });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["activationConfirmed"],
          }),
        ]),
      );
    }
  });

  it("accepts confirmed activation", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse(activationInput)
        .success,
    ).toBe(true);
  });

  it("accepts confirmed reactivation", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...activationInput,
          expectedStatus: "ARCHIVED",
          reason: "REACTIVATED",
        }).success,
    ).toBe(true);
  });

  it("requires the expected previous status", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          expectedStatus: undefined,
        }).success,
    ).toBe(false);
  });

  it("does not accept client-provided author identity", () => {
    const result =
      studentStatusTransitionSchema.parse({
        ...archiveInput,
        changedById: "another-teacher",
        teacherId: "another-teacher",
      });

    expect(result).not.toHaveProperty(
      "changedById",
    );

    expect(result).not.toHaveProperty(
      "teacherId",
    );
  });

  it("requires the expected record version", () => {
    const result =
      studentStatusTransitionSchema.safeParse({
        ...archiveInput,
        expectedUpdatedAt: undefined,
      });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.error.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            path: ["expectedUpdatedAt"],
          }),
        ]),
      );
    }
  });

  it("rejects invalid record timestamps", () => {
    expect(
      studentStatusTransitionSchema
        .safeParse({
          ...archiveInput,
          expectedUpdatedAt: "invalid-date",
        }).success,
    ).toBe(false);
  });
});

describe("Optional activation reason", () => {
  it.each([undefined, "", null])("accepts activation without reason (%s)", reason => {
    expect(studentStatusTransitionSchema.safeParse({ ...activationInput, reason }).success).toBe(true);
  });
  it("still requires activation confirmation", () => {
    expect(studentStatusTransitionSchema.safeParse({ ...activationInput, reason: "", activationConfirmed: false }).success).toBe(false);
  });
  it("still requires a reason for Inactive and Archived", () => {
    for (const status of ["INACTIVE", "ARCHIVED"]) {
      expect(studentStatusTransitionSchema.safeParse({ ...archiveInput, status, reason: "", expectedReturnDate: null }).success).toBe(false);
    }
  });
});
