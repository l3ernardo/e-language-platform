# System context

- **Status:** Draft
- **Date:** 2026-12-03

This document names who uses the pilot and which systems sit outside the platform. It does not choose providers.

## Actors

**Teacher.** One co-founder in the pilot. Uses the teacher workspace to keep student profiles, see the schedule, record a completed lesson, write feedback, and share materials with one student.

**Student.** About 3–4 private online students. Each uses an individual Learning Space to see the next lesson, open the meeting, read materials, and review teacher-written feedback and assigned practice.

A parent or guardian is not an actor in this context. Guardian access is still a discovery question.

## Platform

The platform is one web application. In the pilot it is responsible for:

- Signing the teacher and each student in, and showing each role only its own experience.
- Storing the teacher's first-party availability preferences and recurring or date-specific availability settings in PostgreSQL, as defined by [PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md).
- Storing the student profile and the lesson record the teacher keeps.
- Showing upcoming lessons and the link used to join the live lesson.
- Storing materials shared with a specific student, and teacher-written feedback.
- Storing assigned practice once activities are defined.
- Sending a basic notification when a lesson is booked, once the notification path is chosen.

The platform is not responsible for hosting the video call, operating a payment system, or generating feedback. Payments stay on a manual or external process while the commercial model is open. AI-assisted feedback is deferred by [PDR-0003](../product/decisions/PDR-0003-ai-assisted-feedback-roadmap.md).

## External systems

External booking, calendar synchronization, video, notification, storage, and
payment systems remain unselected. Teacher availability settings themselves
are first-party PostgreSQL data; external booking is outside Task 008.

| System | Role in the pilot | Platform relationship |
| --- | --- | --- |
| Scheduling service | Possible future booking, cancellation, and rescheduling | Not selected. It is not the source of truth for Task 008 availability. |
| Calendar | Possible external calendar synchronization | Not selected. Task 008's calendar visualizes first-party configured availability. |
| Video conferencing | The live lesson | The platform stores and shows the meeting link. It does not carry the call. |
| Notification channel | Booking notices | Adapter, once the channel is chosen. |
| File storage | Teacher-shared materials | Adapter, once formats are chosen. The permission to see a file stays in the platform. |
| Payment | Commercial arrangement | Out of band. No integration in the pilot. |

## Boundary

```mermaid
flowchart LR
  teacher[Teacher]
  student[Student]
  platform[Language platform]
  schedule[Scheduling and calendar]
  video[Video conferencing]
  files[File storage]
  notify[Notifications]
  payment[Payment process]

  teacher --> platform
  student --> platform
  platform -.->|future booking, if approved| schedule
  platform --> files
  platform --> notify
  platform -->|meeting link only| video
  teacher -.->|manual| payment
  student -.->|manual| payment
```

The student and the teacher work in the platform before and after the lesson. The live lesson itself happens in the video tool. A booking in the scheduling service becomes a lesson in the platform only when the platform records it as such. Completing a lesson, writing feedback, and assigning practice happen in the platform even if the calendar event lives elsewhere.

Task 008 adds teacher-owned configured availability, but does not book
students, create lesson events, or synchronize an external calendar.

## Related

- [overview.md](overview.md)
- [domain-model.md](domain-model.md)
- [ADR-001](decisions/ADR-001-application-technology-stack.md)
- [student-journey.md](../product/student-journey.md)
