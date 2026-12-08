
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createStudentSchema,
  updateStudentSchema,
} from "@/lib/validations/student.schema";

const validStudent = {
  name: "Mariana Alves",
  email: "mariana@example.com",
  phone: "123456789",
};

describe("Student registration validation", () => {
  it("accepts valid registration information", () => {
    expect(
      createStudentSchema.safeParse(validStudent).success,
    ).toBe(true);
  });

  it("rejects missing email", () => {
    expect(
      createStudentSchema.safeParse({
        name: validStudent.name,
      }).success,
    ).toBe(false);
  });

  it.each(["", " ", "   "])(
    "rejects empty email: %j",
    (email) => {
      expect(
        createStudentSchema.safeParse({
          ...validStudent,
          email,
        }).success,
      ).toBe(false);
    },
  );

  it.each([
    "invalid-email",
    "student@",
    "@example.com",
    "student example.com",
  ])("rejects invalid email: %s", (email) => {
    expect(
      createStudentSchema.safeParse({
        ...validStudent,
        email,
      }).success,
    ).toBe(false);
  });

  it("normalizes email", () => {
    const result = createStudentSchema.parse({
      ...validStudent,
      email: "  MARIANA@EXAMPLE.COM  ",
    });

    expect(result.email).toBe(
      "mariana@example.com",
    );
  });

  it("allows registration without a phone", () => {
    expect(
      createStudentSchema.safeParse({
        name: validStudent.name,
        email: validStudent.email,
      }).success,
    ).toBe(true);
  });

  it("rejects excessively long email", () => {
    expect(
      createStudentSchema.safeParse({
        ...validStudent,
        email: "a".repeat(250) + "@example.com",
      }).success,
    ).toBe(false);
  });
});

describe("Student update validation", () => {
  it("accepts existing students with email", () => {
    expect(
      updateStudentSchema.safeParse(validStudent).success,
    ).toBe(true);
  });

  it("permits missing email for legacy records", () => {
    expect(
      updateStudentSchema.safeParse({
        name: validStudent.name,
      }).success,
    ).toBe(true);
  });

  it("permits blank email at schema level", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        email: "",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email during editing", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        email: "invalid-email",
      }).success,
    ).toBe(false);
  });

  it("strips invalid academic status from profile updates", () => {
    const result = updateStudentSchema.parse({
      ...validStudent,
      status: "UNKNOWN",
    });

    expect(result).toEqual(validStudent);
    expect(result).not.toHaveProperty("status");
  });

  it("strips academic status fields from profile updates", () => {
    const result = updateStudentSchema.parse({
      ...validStudent,
      status: "ARCHIVED",
      statusReason: "WITHDRAWN",
      statusChangedAt: new Date(),
      expectedReturnDate: "2027-02-01",
    });

    expect(result).toEqual(validStudent);

    expect(result).not.toHaveProperty("status");
    expect(result).not.toHaveProperty("statusReason");
    expect(result).not.toHaveProperty("statusChangedAt");
    expect(result).not.toHaveProperty("expectedReturnDate");
  });

  it("strips ownership and account injection", () => {
    const result = updateStudentSchema.parse({
      ...validStudent,
      teacherId: "another-teacher",
      userId: "another-user",
      changedById: "another-teacher",
    });

    expect(result).toEqual(validStudent);

    expect(result).not.toHaveProperty("teacherId");
    expect(result).not.toHaveProperty("userId");
    expect(result).not.toHaveProperty("changedById");
  });
});
