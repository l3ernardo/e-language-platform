
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  createLesson: vi.fn(),
  publishLesson: vi.fn(),
  confirmLessonBooking: vi.fn(),
  declineLessonBooking: vi.fn(),
  assignLessonStudents: vi.fn(),
  updateLessonAttendance: vi.fn(),
  reviewLessonAbsence: vi.fn(),
  getTeacherLessons: vi.fn(),
  getAvailabilityCalendarData: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/booking/attendance-service", () => ({
  updateLessonAttendance: mocks.updateLessonAttendance,
}));

vi.mock("@/lib/booking/booking-service", () => ({
  createLesson: mocks.createLesson,
  publishLesson: mocks.publishLesson,
  confirmLessonBooking: mocks.confirmLessonBooking,
  declineLessonBooking: mocks.declineLessonBooking,
  reviewLessonAbsence: mocks.reviewLessonAbsence,
  assignLessonStudents: mocks.assignLessonStudents,
  updateLessonAttendance: mocks.updateLessonAttendance,
}));

vi.mock("@/lib/booking/lesson-queries", () => ({
  getTeacherLessons: mocks.getTeacherLessons,
}));

vi.mock("@/lib/scheduling/availability-service", () => ({
  getAvailabilityCalendarData:
    mocks.getAvailabilityCalendarData,
}));

import {
  createTeacherLesson,
  publishTeacherLesson,
  confirmTeacherBooking,
  declineTeacherBooking,
  assignTeacherLessonStudents,
  recordTeacherLessonAttendance,
  submitTeacherAbsenceReview,
  loadTeacherCalendarLessons,
  loadTeachingCalendarRange,
} from "@/app/teacher/calendar/lesson-actions";

const lessonId =
  "550e8400-e29b-41d4-a716-446655440001";

const studentId =
  "550e8400-e29b-41d4-a716-446655440002";

const bookingId =
  "550e8400-e29b-41d4-a716-446655440003";

const calendarPath = "/teacher/calendar";

const studentLessonsPath = "/student/lessons";

const lessonPath =
  `${calendarPath}/lessons/${lessonId}`;

const failure = {
  success: false,
  reason: "CONFLICT",
  message:
    "The requested operation conflicts with existing data.",
};

const lessonInput = {
  title: "English conversation",
  kind: "GROUP",
  capacity: 4,
  startsAt: "2027-02-08T13:00:00.000Z",
  endsAt: "2027-02-08T14:00:00.000Z",
};

const revisionInput = {
  lessonId,
  revision: 1,
};

const assignmentInput = {
  lessonId,
  revision: 1,
  studentIds: [studentId],
};

const calendarRange = {
  fromDate: "2027-02-08",
  toDateExclusive: "2027-02-15",
};

const creationSuccess = {
  success: true,
  data: {
    lessonId,
    revision: 0,
  },
};

const publicationSuccess = {
  success: true,
  data: {
    lessonId,
    revision: 2,
  },
};

const confirmationSuccess = {
  success: true,
  data: {
    bookingId,
    status: "CONFIRMED",
  },
};

const declineSuccess = {
  success: true,
  data: {
    bookingId,
    status: "DECLINED",
  },
};

const assignmentSuccess = {
  success: true,
  data: {
    lessonId,
    revision: 2,
    bookingIds: [bookingId],
    confirmedCount: 1,
  },
};

function expectStudentLessonsRevalidated() {
  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    studentLessonsPath,
    "layout",
  );
}

function expectLessonViewsRevalidated() {
  expectStudentLessonsRevalidated();

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(calendarPath);

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(lessonPath);

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledTimes(3);
}

function expectBookingViewsRevalidated() {
  expectStudentLessonsRevalidated();

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledWith(
    calendarPath,
    "layout",
  );

  expect(
    mocks.revalidatePath,
  ).toHaveBeenCalledTimes(2);
}

beforeEach(() => {
  vi.resetAllMocks();

  mocks.getTeacherLessons.mockResolvedValue([]);

  mocks.getAvailabilityCalendarData.mockResolvedValue({
    timeZone: "America/Sao_Paulo",
    events: [],
  });
});

describe("teacher lesson creation action", () => {
  it("records attendance and revalidates student and teacher views", async () => {
    const input = { bookingId, status: "ATTENDED" };
    const result = { success: true, status: "ATTENDED" };
    mocks.updateLessonAttendance.mockResolvedValue(result);

    await expect(recordTeacherLessonAttendance(input)).resolves.toEqual(result);
    expect(mocks.updateLessonAttendance).toHaveBeenCalledWith(input);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/student/lessons", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/teacher/calendar", "layout");
  });

  it("submits absence review and revalidates only successful decisions", async () => {
    const input = { bookingId, expectedVersion: 0, attendanceStatus: "EXCUSED_ABSENCE", classAccountingStatus: "NOT_USED" };
    const result = { success: true, data: { bookingId, lessonId, revision: 1 } };
    mocks.reviewLessonAbsence.mockResolvedValue(result);
    expect(await submitTeacherAbsenceReview(input)).toEqual(result);
    expect(mocks.reviewLessonAbsence).toHaveBeenCalledWith(input);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/student/lessons", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/student/lessons");
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/student/lessons/${lessonId}`);
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/student/lessons/${lessonId}/manage`);
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/student/lessons/${lessonId}/manage/absence`);
    expect(mocks.revalidatePath).toHaveBeenCalledWith(`/teacher/calendar/lessons/${lessonId}`);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/teacher/calendar", "layout");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/teacher");
    mocks.revalidatePath.mockClear();
    mocks.reviewLessonAbsence.mockResolvedValue(failure);
    expect(await submitTeacherAbsenceReview(input)).toEqual(failure);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
  });

  it("delegates lesson creation to the booking service", async () => {
    mocks.createLesson.mockResolvedValue(
      creationSuccess,
    );

    expect(
      await createTeacherLesson(lessonInput),
    ).toEqual(creationSuccess);

    expect(
      mocks.createLesson,
    ).toHaveBeenCalledWith(lessonInput);
  });

  it("revalidates the calendar after successful creation", async () => {
    mocks.createLesson.mockResolvedValue(
      creationSuccess,
    );

    await createTeacherLesson(lessonInput);

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(calendarPath);
  });

  it("does not revalidate after failed creation", async () => {
    mocks.createLesson.mockResolvedValue(failure);

    expect(
      await createTeacherLesson(lessonInput),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("does not invalidate student lesson views when creating a draft", async () => {
    mocks.createLesson.mockResolvedValue(
      creationSuccess,
    );

    await createTeacherLesson(lessonInput);

    expect(
      mocks.revalidatePath.mock.calls,
    ).toEqual([[calendarPath]]);
  });

  it("propagates unexpected creation errors without revalidation", async () => {
    mocks.createLesson.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      createTeacherLesson(lessonInput),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});

describe("teacher lesson publishing action", () => {
  it("delegates lesson publishing to the booking service", async () => {
    mocks.publishLesson.mockResolvedValue(
      publicationSuccess,
    );

    expect(
      await publishTeacherLesson(revisionInput),
    ).toEqual(publicationSuccess);

    expect(
      mocks.publishLesson,
    ).toHaveBeenCalledWith(revisionInput);
  });

  it("revalidates the calendar and lesson details", async () => {
    mocks.publishLesson.mockResolvedValue(
      publicationSuccess,
    );

    await publishTeacherLesson(revisionInput);

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(calendarPath);

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(lessonPath);
  });

  it("does not revalidate after failed publishing", async () => {
    mocks.publishLesson.mockResolvedValue(failure);

    expect(
      await publishTeacherLesson(revisionInput),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("revalidates student discovery after publishing a lesson", async () => {
    mocks.publishLesson.mockResolvedValue(
      publicationSuccess,
    );

    await publishTeacherLesson(revisionInput);

    expectLessonViewsRevalidated();
  });

  it("propagates unexpected publishing errors without revalidation", async () => {
    mocks.publishLesson.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      publishTeacherLesson(revisionInput),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});

describe("teacher booking confirmation action", () => {
  it("delegates booking confirmation and revalidates the calendar", async () => {
    mocks.confirmLessonBooking.mockResolvedValue(
      confirmationSuccess,
    );

    expect(
      await confirmTeacherBooking({ bookingId }),
    ).toEqual(confirmationSuccess);

    expect(
      mocks.confirmLessonBooking,
    ).toHaveBeenCalledWith({ bookingId });

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(
      calendarPath,
      "layout",
    );
  });

  it("does not revalidate after failed confirmation", async () => {
    mocks.confirmLessonBooking.mockResolvedValue(
      failure,
    );

    expect(
      await confirmTeacherBooking({ bookingId }),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("revalidates student booking views after confirmation", async () => {
    mocks.confirmLessonBooking.mockResolvedValue(
      confirmationSuccess,
    );

    await confirmTeacherBooking({ bookingId });

    expectBookingViewsRevalidated();
  });

  it.each([
    "FORBIDDEN",
    "FULL",
    "NOT_AVAILABLE",
    "INVALID_TRANSITION",
  ])(
    "preserves a %s confirmation failure without revalidation",
    async (reason) => {
      const result = {
        success: false,
        reason,
        message: "Booking confirmation rejected.",
      };

      mocks.confirmLessonBooking.mockResolvedValue(
        result,
      );

      expect(
        await confirmTeacherBooking({ bookingId }),
      ).toEqual(result);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );

  it("propagates unexpected confirmation errors", async () => {
    mocks.confirmLessonBooking.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      confirmTeacherBooking({ bookingId }),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("does not call the decline service when confirming", async () => {
    mocks.confirmLessonBooking.mockResolvedValue(
      confirmationSuccess,
    );

    await confirmTeacherBooking({ bookingId });

    expect(
      mocks.declineLessonBooking,
    ).not.toHaveBeenCalled();
  });
});

describe("teacher booking decline action", () => {
  it("delegates booking decline and revalidates the calendar", async () => {
    mocks.declineLessonBooking.mockResolvedValue(
      declineSuccess,
    );

    expect(
      await declineTeacherBooking({ bookingId }),
    ).toEqual(declineSuccess);

    expect(
      mocks.declineLessonBooking,
    ).toHaveBeenCalledWith({ bookingId });

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(
      calendarPath,
      "layout",
    );
  });

  it("does not revalidate after failed decline", async () => {
    mocks.declineLessonBooking.mockResolvedValue(
      failure,
    );

    expect(
      await declineTeacherBooking({ bookingId }),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("revalidates student booking views after declining a request", async () => {
    mocks.declineLessonBooking.mockResolvedValue(
      declineSuccess,
    );

    await declineTeacherBooking({ bookingId });

    expectBookingViewsRevalidated();
  });

  it.each([
    "FORBIDDEN",
    "NOT_FOUND",
    "INVALID_TRANSITION",
  ])(
    "preserves a %s decline failure without revalidation",
    async (reason) => {
      const result = {
        success: false,
        reason,
        message: "Booking decline rejected.",
      };

      mocks.declineLessonBooking.mockResolvedValue(
        result,
      );

      expect(
        await declineTeacherBooking({ bookingId }),
      ).toEqual(result);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );

  it("propagates unexpected decline errors", async () => {
    mocks.declineLessonBooking.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      declineTeacherBooking({ bookingId }),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("does not call the confirmation service when declining", async () => {
    mocks.declineLessonBooking.mockResolvedValue(
      declineSuccess,
    );

    await declineTeacherBooking({ bookingId });

    expect(
      mocks.confirmLessonBooking,
    ).not.toHaveBeenCalled();
  });
});

describe("teacher participant assignment action", () => {
  it("delegates participant assignment to the booking service", async () => {
    mocks.assignLessonStudents.mockResolvedValue(
      assignmentSuccess,
    );

    expect(
      await assignTeacherLessonStudents(
        assignmentInput,
      ),
    ).toEqual(assignmentSuccess);

    expect(
      mocks.assignLessonStudents,
    ).toHaveBeenCalledWith(assignmentInput);
  });

  it("revalidates the calendar and lesson details after assignment", async () => {
    mocks.assignLessonStudents.mockResolvedValue(
      assignmentSuccess,
    );

    await assignTeacherLessonStudents(
      assignmentInput,
    );

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(calendarPath);

    expect(
      mocks.revalidatePath,
    ).toHaveBeenCalledWith(lessonPath);
  });

  it("does not revalidate after failed assignment", async () => {
    mocks.assignLessonStudents.mockResolvedValue(
      failure,
    );

    expect(
      await assignTeacherLessonStudents(
        assignmentInput,
      ),
    ).toEqual(failure);

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("propagates unexpected service errors without revalidation", async () => {
    mocks.assignLessonStudents.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      assignTeacherLessonStudents(
        assignmentInput,
      ),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("revalidates student lesson views after direct assignment", async () => {
    mocks.assignLessonStudents.mockResolvedValue(
      assignmentSuccess,
    );

    await assignTeacherLessonStudents(
      assignmentInput,
    );

    expectLessonViewsRevalidated();
  });

  it.each([
    "FORBIDDEN",
    "FULL",
    "STALE_REVISION",
    "ALREADY_EXISTS",
  ])(
    "preserves a %s assignment failure without revalidation",
    async (reason) => {
      const result = {
        success: false,
        reason,
        message: "Participant assignment rejected.",
      };

      mocks.assignLessonStudents.mockResolvedValue(
        result,
      );

      expect(
        await assignTeacherLessonStudents(
          assignmentInput,
        ),
      ).toEqual(result);

      expect(
        mocks.revalidatePath,
      ).not.toHaveBeenCalled();
    },
  );
});

describe("teacher calendar loading actions", () => {
  it("delegates raw lesson retrieval to the teacher query service", async () => {
    const range = {
      start: "2027-02-08T00:00:00.000Z",
      end: "2027-02-15T00:00:00.000Z",
    };

    expect(
      await loadTeacherCalendarLessons(range),
    ).toEqual([]);

    expect(
      mocks.getTeacherLessons,
    ).toHaveBeenCalledWith(range);
  });

  it("loads availability using the requested calendar range", async () => {
    await loadTeachingCalendarRange(
      calendarRange,
    );

    expect(
      mocks.getAvailabilityCalendarData,
    ).toHaveBeenCalledWith(calendarRange);
  });

  it("converts local calendar dates into absolute instants", async () => {
    await loadTeachingCalendarRange(
      calendarRange,
    );

    expect(
      mocks.getTeacherLessons,
    ).toHaveBeenCalledTimes(1);

    const [range] =
      mocks.getTeacherLessons.mock.calls[0];

    expect(
      new Date(range.start).toISOString(),
    ).toBe("2027-02-08T03:00:00.000Z");

    expect(
      new Date(range.end).toISOString(),
    ).toBe("2027-02-15T03:00:00.000Z");
  });

  it("combines availability and lesson calendar events", async () => {
    const availabilityEvent = {
      id: "availability-1",
      title: "Configured availability",
      start: "2027-02-08T12:00:00Z",
      end: "2027-02-08T16:00:00Z",
    };

    mocks.getAvailabilityCalendarData.mockResolvedValue({
      timeZone: "America/Sao_Paulo",
      events: [availabilityEvent],
    });

    mocks.getTeacherLessons.mockResolvedValue([
      {
        id: lessonId,
        title: "English conversation",
        kind: "GROUP",
        status: "PUBLISHED",
        capacity: 4,
        confirmedCount: 1,
        requestedCount: 0,
        startsAt: "2027-02-08T13:00:00.000Z",
        endsAt: "2027-02-08T14:00:00.000Z",
        timeZone: "America/Sao_Paulo",
        revision: 2,
      },
    ]);

    const result =
      await loadTeachingCalendarRange(
        calendarRange,
      );

    expect(result.timeZone).toBe(
      "America/Sao_Paulo",
    );

    expect(result.events).toHaveLength(2);

    expect(result.events).toEqual(
      expect.arrayContaining([
        availabilityEvent,
        expect.objectContaining({
          id: `lesson-${lessonId}`,
          title: "English conversation",
          extendedProps: expect.objectContaining({
            eventType: "lesson",
            lessonId,
            status: "PUBLISHED",
            statusLabel: "Confirmed",
            bookingSummary: "1/4",
            kind: "GROUP",
          }),
        }),
      ]),
    );
  });

  it("returns an empty calendar when no time zone is configured", async () => {
    mocks.getAvailabilityCalendarData.mockResolvedValue({
      timeZone: null,
      events: [],
    });

    expect(
      await loadTeachingCalendarRange(
        calendarRange,
      ),
    ).toEqual({
      timeZone: null,
      events: [],
    });

    expect(
      mocks.getTeacherLessons,
    ).not.toHaveBeenCalled();
  });

  it("does not retrieve lessons when availability authorization fails", async () => {
    mocks.getAvailabilityCalendarData.mockRejectedValue(
      new Error("Forbidden"),
    );

    await expect(
      loadTeachingCalendarRange(
        calendarRange,
      ),
    ).rejects.toThrow("Forbidden");

    expect(
      mocks.getTeacherLessons,
    ).not.toHaveBeenCalled();
  });

  it("does not revalidate paths during read-only calendar operations", async () => {
    await loadTeachingCalendarRange(
      calendarRange,
    );

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("propagates lesson query errors without revalidation", async () => {
    mocks.getTeacherLessons.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      loadTeachingCalendarRange(
        calendarRange,
      ),
    ).rejects.toThrow("Database unavailable");

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });

  it("does not revalidate paths during direct lesson retrieval", async () => {
    await loadTeacherCalendarLessons({
      start: "2027-02-08T00:00:00.000Z",
      end: "2027-02-15T00:00:00.000Z",
    });

    expect(
      mocks.revalidatePath,
    ).not.toHaveBeenCalled();
  });
});
