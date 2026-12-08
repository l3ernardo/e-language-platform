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
      createStudentSchema.safeParse(validStudent)
        .success,
    ).toBe(true);
  });

  it("rejects missing email", () => {
    expect(
      createStudentSchema.safeParse({
        name: "Mariana Alves",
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
        email:
          "a".repeat(250) + "@example.com",
      }).success,
    ).toBe(false);
  });
});

describe("Student update validation", () => {
  it("accepts existing students with email", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        status: "ACTIVE",
      }).success,
    ).toBe(true);
  });

  it("permits missing email for legacy records", () => {
    expect(
      updateStudentSchema.safeParse({
        name: validStudent.name,
        status: "ACTIVE",
      }).success,
    ).toBe(true);
  });

  it("permits blank email at schema level", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        email: "",
        status: "ACTIVE",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid email during editing", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        email: "invalid-email",
        status: "ACTIVE",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid academic status", () => {
    expect(
      updateStudentSchema.safeParse({
        ...validStudent,
        status: "UNKNOWN",
      }).success,
    ).toBe(false);
  });
});