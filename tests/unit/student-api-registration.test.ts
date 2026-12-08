
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const {
  getCurrentUserMock,
  createStudentMock,
  directCreateMock,
} = vi.hoisted(() => ({
  getCurrentUserMock: vi.fn(),
  createStudentMock: vi.fn(),
  directCreateMock: vi.fn(),
}));

vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUser: getCurrentUserMock,
}));

vi.mock("@/lib/students/student-management", () => ({
  createStudent: createStudentMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    student: {
      create: directCreateMock,
    },
  },
}));

import { POST } from "@/app/api/students/route";

const validInput = {
  name: "Alex Morgan",
  email: "alex@example.com",
  phone: "123456789",
};

const registeredStudent = {
  id: "student-1",
  ...validInput,

  status: "INACTIVE",

  statusReason:
    "PAYMENT_AWAITING_CONFIRMATION",

  userId: null,

  createdAt: new Date(
    "2026-12-08T12:00:00.000Z",
  ),

  updatedAt: new Date(
    "2026-12-08T12:00:00.000Z",
  ),
};

function createRequest(body: unknown) {
  return new Request(
    "http://localhost/api/students",
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify(body),
    },
  );
}

beforeEach(() => {
  vi.resetAllMocks();

  getCurrentUserMock.mockResolvedValue({
    id: "teacher-1",
    role: "TEACHER",
  });

  createStudentMock.mockResolvedValue({
    success: true,
    student: registeredStudent,
  });
});

describe("Student API registration", () => {
  it("rejects unauthenticated requests", async () => {
    getCurrentUserMock.mockResolvedValueOnce(
      null,
    );

    const response = await POST(
      createRequest(validInput),
    );

    expect(response.status).toBe(401);

    expect(createStudentMock)
      .not.toHaveBeenCalled();
  });

  it("rejects non-teacher requests", async () => {
    getCurrentUserMock.mockResolvedValueOnce({
      id: "student-user",
      role: "STUDENT",
    });

    const response = await POST(
      createRequest(validInput),
    );

    expect(response.status).toBe(403);

    expect(createStudentMock)
      .not.toHaveBeenCalled();
  });

  it("rejects malformed JSON", async () => {
    const request = new Request(
      "http://localhost/api/students",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: "{ invalid-json",
      },
    );

    const response = await POST(request);

    expect(response.status).toBe(400);

    expect(createStudentMock)
      .not.toHaveBeenCalled();
  });

  it("rejects registration without email", async () => {
    const response = await POST(
      createRequest({
        name: "Alex Morgan",
      }),
    );

    expect(response.status).toBe(400);

    expect(createStudentMock)
      .not.toHaveBeenCalled();
  });

  it("rejects invalid email", async () => {
    const response = await POST(
      createRequest({
        ...validInput,
        email: "invalid-email",
      }),
    );

    expect(response.status).toBe(400);

    expect(createStudentMock)
      .not.toHaveBeenCalled();
  });

  it("delegates registration to the shared service", async () => {
    const response = await POST(
      createRequest(validInput),
    );

    expect(response.status).toBe(201);

    expect(createStudentMock)
      .toHaveBeenCalledTimes(1);

    expect(createStudentMock)
      .toHaveBeenCalledWith(validInput);

    expect(directCreateMock)
      .not.toHaveBeenCalled();
  });

  it("returns the initial inactive status", async () => {
    const response = await POST(
      createRequest(validInput),
    );

    const body = await response.json();

    expect(body.student.status)
      .toBe("INACTIVE");
  });

  it("normalizes email before registration", async () => {
    await POST(
      createRequest({
        ...validInput,
        email: "  ALEX@EXAMPLE.COM  ",
      }),
    );

    expect(createStudentMock)
      .toHaveBeenCalledWith({
        ...validInput,
        email: "alex@example.com",
      });
  });

  it("ignores attempted status and ownership injection", async () => {
    const response = await POST(
      createRequest({
        ...validInput,

        status: "ACTIVE",
        statusReason: "PAYMENT_CONFIRMED",
        teacherId: "another-teacher",
        changedById: "another-teacher",
        userId: "another-user",
      }),
    );

    expect(response.status).toBe(201);

    expect(createStudentMock)
      .toHaveBeenCalledWith(validInput);

    expect(directCreateMock)
      .not.toHaveBeenCalled();
  });

  it("preserves the existing API response shape", async () => {
    const response = await POST(
      createRequest(validInput),
    );

    const body = await response.json();

    expect(body).toEqual({
      student: {
        id: "student-1",
        ...validInput,
        status: "INACTIVE",

        createdAt:
          "2026-12-08T12:00:00.000Z",
      },
    });
  });

  it("returns a server error when registration fails", async () => {
    createStudentMock.mockResolvedValueOnce({
      success: false,
      message: "Unable to register student.",
    });

    const response = await POST(
      createRequest(validInput),
    );

    expect(response.status).toBe(500);

    expect(await response.json()).toEqual({
      error: "Unable to register student",
    });
  });

  it("handles unexpected registration errors", async () => {
    createStudentMock.mockRejectedValueOnce(
      new Error("Unexpected database failure"),
    );

    const response = await POST(
      createRequest(validInput),
    );

    expect(response.status).toBe(500);

    expect(directCreateMock)
      .not.toHaveBeenCalled();
  });
});
