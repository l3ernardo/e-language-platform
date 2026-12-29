
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  requestLessonBooking: vi.fn(),
  requestStudentBookingSlot: vi.fn(),
  getStudentBookableAvailability: vi.fn(),
  cancelBookingAsStudent: vi.fn(),
  notifyAbsenceAsStudent: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/booking/student-booking-availability", () => ({
  getStudentBookableAvailability: mocks.getStudentBookableAvailability,
}));

vi.mock("@/lib/booking/booking-service", () => ({
  requestLessonBooking:
    mocks.requestLessonBooking,
  requestStudentBookingSlot: mocks.requestStudentBookingSlot,

  cancelBookingAsStudent:
    mocks.cancelBookingAsStudent,
  notifyAbsenceAsStudent: mocks.notifyAbsenceAsStudent,
}));

import {
  requestStudentLessonBooking,
  cancelStudentLessonBooking,
  notifyStudentLessonAbsence,
} from "@/app/student/lessons/lesson-actions";

const lessonId =
  "550e8400-e29b-41d4-a716-446655440001";

const bookingId =
  "550e8400-e29b-41d4-a716-446655440002";

const requestInput = {
  lessonId,
};

const cancellationInput = {
  bookingId,
};

const requestSuccess = {
  success: true,
  data: {
    bookingId,
    status: "REQUESTED",
  },
} as const;

const cancellationSuccess = {
  success: true,
  data: {
    bookingId,
    status: "CANCELLED",
  },
} as const;

const failureReasons = [
  "VALIDATION",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "NOT_AVAILABLE",
  "FULL",
  "TIME_ZONE_REQUIRED",
  "STALE_REVISION",
  "INVALID_TRANSITION",
  "ALREADY_EXISTS",
] as const;

function expectBookingViewsRevalidated() {
  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledTimes(9);

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/student",
  );

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/student/lessons",
  );

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/student/lessons/[lessonId]",
    "page",
  );

  for (const route of ["manage", "manage/cancel", "manage/absence"]) {
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/student/lessons/[lessonId]/${route}`, "page");
  }

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/teacher",
  );

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/teacher/calendar",
  );

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    "/teacher/calendar/lessons/[lessonId]",
    "page",
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("student booking request action", () => {
  it("delegates booking requests to the booking service", async () => {
    mocks.requestLessonBooking.mockResolvedValue(
      requestSuccess,
    );

    const result =
      await requestStudentLessonBooking(
        requestInput,
      );

    expect(result).toEqual(requestSuccess);

    expect(
      mocks.requestLessonBooking,
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.requestLessonBooking,
    ).toHaveBeenCalledWith(requestInput);
  });

  it("revalidates student and teacher booking views after a successful request", async () => {
    mocks.requestLessonBooking.mockResolvedValue(
      requestSuccess,
    );

    await requestStudentLessonBooking(
      requestInput,
    );

    expectBookingViewsRevalidated();
  });

  it("does not call the cancellation service when requesting a booking", async () => {
    mocks.requestLessonBooking.mockResolvedValue(
      requestSuccess,
    );

    await requestStudentLessonBooking(
      requestInput,
    );

    expect(
      mocks.cancelBookingAsStudent,
    ).not.toHaveBeenCalled();
  });

  it.each(failureReasons)(
    "preserves a %s failure without revalidating booking views",
    async (reason) => {
      const failure = {
        success: false,
        reason,
        message:
          "The booking request could not be completed.",
      };

      mocks.requestLessonBooking.mockResolvedValue(
        failure,
      );

      expect(
        await requestStudentLessonBooking(
          requestInput,
        ),
      ).toEqual(failure);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );

  it("propagates unexpected booking service errors", async () => {
    mocks.requestLessonBooking.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      requestStudentLessonBooking(
        requestInput,
      ),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("delegates input validation to the booking service", async () => {
    const invalidInput = {
      lessonId: "invalid-id",
    };

    const failure = {
      success: false,
      reason: "VALIDATION",
      message: "Invalid booking input.",
    };

    mocks.requestLessonBooking.mockResolvedValue(
      failure,
    );

    expect(
      await requestStudentLessonBooking(
        invalidInput,
      ),
    ).toEqual(failure);

    expect(
      mocks.requestLessonBooking,
    ).toHaveBeenCalledWith(invalidInput);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});

describe("student booking cancellation action", () => {
  it("delegates cancellation to the student booking service", async () => {
    mocks.cancelBookingAsStudent.mockResolvedValue(
      cancellationSuccess,
    );

    const result =
      await cancelStudentLessonBooking(
        cancellationInput,
      );

    expect(result).toEqual(
      cancellationSuccess,
    );

    expect(
      mocks.cancelBookingAsStudent,
    ).toHaveBeenCalledTimes(1);

    expect(
      mocks.cancelBookingAsStudent,
    ).toHaveBeenCalledWith(
      cancellationInput,
    );
  });

  it("revalidates student and teacher booking views after successful cancellation", async () => {
    mocks.cancelBookingAsStudent.mockResolvedValue(
      cancellationSuccess,
    );

    await cancelStudentLessonBooking(
      cancellationInput,
    );

    expectBookingViewsRevalidated();
  });

  it("does not call the booking request service during cancellation", async () => {
    mocks.cancelBookingAsStudent.mockResolvedValue(
      cancellationSuccess,
    );

    await cancelStudentLessonBooking(
      cancellationInput,
    );

    expect(
      mocks.requestLessonBooking,
    ).not.toHaveBeenCalled();
  });

  it.each(failureReasons)(
    "preserves a %s failure without revalidating booking views",
    async (reason) => {
      const failure = {
        success: false,
        reason,
        message:
          "The booking could not be cancelled.",
      };

      mocks.cancelBookingAsStudent.mockResolvedValue(
        failure,
      );

      expect(
        await cancelStudentLessonBooking(
          cancellationInput,
        ),
      ).toEqual(failure);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );

  it("propagates unexpected cancellation service errors", async () => {
    mocks.cancelBookingAsStudent.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      cancelStudentLessonBooking(
        cancellationInput,
      ),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("delegates cancellation input validation to the booking service", async () => {
    const invalidInput = {
      bookingId: "invalid-id",
    };

    const failure = {
      success: false,
      reason: "VALIDATION",
      message: "Invalid cancellation input.",
    };

    mocks.cancelBookingAsStudent.mockResolvedValue(
      failure,
    );

    expect(
      await cancelStudentLessonBooking(
        invalidInput,
      ),
    ).toEqual(failure);

    expect(
      mocks.cancelBookingAsStudent,
    ).toHaveBeenCalledWith(invalidInput);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});

describe("student absence notification action", () => {
  const input = { bookingId, reason: "OTHER", details: "Optional note" };
  it("passes the complete report to the service and revalidates booking screens", async () => {
    const success = { success: true, data: { bookingId, absenceNotifiedAt: "2027-02-09T10:00:00.000Z" } };
    mocks.notifyAbsenceAsStudent.mockResolvedValue(success);
    expect(await notifyStudentLessonAbsence(input)).toEqual(success);
    expect(mocks.notifyAbsenceAsStudent).toHaveBeenCalledWith(input);
    expectBookingViewsRevalidated();
  });
  it("does not revalidate when the report is rejected", async () => {
    mocks.notifyAbsenceAsStudent.mockResolvedValue({ success: false, reason: "VALIDATION", message: "Review details" });
    expect(await notifyStudentLessonAbsence(input)).toMatchObject({ success: false });
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });
});
