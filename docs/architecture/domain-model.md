# Domain model

- **Status:** Draft — conceptual
- **Date:** 2026-12-03

This model names the records the pilot needs so the learning cycle can be stored and shown. It is not a database schema, an API, or a list of screens. Field-level rules stay in discovery until a product decision closes them.

## Modules

The pilot is one application. These modules are boundaries inside it. See [ADR-002](decisions/ADR-002-modular-monolith-architecture.md).

| Module | Owns | Does not own |
| --- | --- | --- |
| Identity | Users, sign-in, and the teacher or student role | Student academic history |
| Scheduling | Availability, bookings, cancellation, rescheduling, and the link to a provider event | Lesson history and feedback |
| Academic | Student profiles, lessons, completion, and lesson history | Provider calendar payloads |
| Learning Hub | Materials shared with a student, and assigned practice | Whether a booking is allowed |
| Progress | Teacher-written feedback and the thin progress record the pilot needs | Generated feedback |

Identity, Scheduling, Academic, Learning Hub, and Progress are the candidate areas from the project direction. A module with nothing to do in the pilot stays a boundary, not a built subsystem. Progress in the first version is the feedback the teacher writes and the student reads. It is not an analytics product.

## Records

**User.** A person who can sign in. In the pilot, a user is either the teacher or a student.

**Student profile.** The teacher's record of a learner: who they are and the background the teacher needs. Creating a profile and creating a login are related steps. Discovery has not closed onboarding, so the model does not force them to happen together.

**Availability.** A time the teacher can teach. During the pilot this may be read from the scheduling provider.

**Booking.** The agreement that a lesson will happen at a time, including a later cancellation or reschedule. A booking may point at an external event. The external event is not the booking.

**Lesson.** The educational event for one student and the teacher. It has a time, a meeting link, and a completion state. A lesson refers to a booking. It does not embed the provider's record.

**Lesson history.** What the teacher records when the lesson is done. The exact contents are open.

**Feedback.** Text the teacher writes for one student about learning, associated with a lesson or with the student between lessons. The teacher is the author. The pilot stores no generated draft. Cardinality stays open: one note or several is a product rule, not an architectural one.

**Material.** An artifact the teacher shares with one specific student. Who may see it is an academic permission. Where the bytes are stored is an adapter concern.

**Practice.** Work the teacher assigns to one student after a lesson. The MVP includes it when activities are defined. The model does not require practice to be finished before the next booking. That rule is an unvalidated hypothesis.

**Learning Space.** The student experience: that student's upcoming lesson, meeting link, materials, history, feedback, and practice. It is a view over the records above, not a second copy of them.

## Learning cycle

| Stage | Record that carries it | Written by |
| --- | --- | --- |
| Live lesson | Lesson, meeting link, then lesson history | Teacher, after the lesson |
| Personalized feedback | Feedback | Teacher |
| Targeted practice | Practice, and any material attached to it | Teacher |
| Next lesson | Booking and the next lesson | Teacher or student, once booking rules are decided |

Each stage should leave something the next stage can show. The fields themselves remain a discovery item, as stated in [PDR-0002](../product/decisions/PDR-0002-learning-cycle.md).

## Rules already fixed

- One teacher and a handful of students. No second teacher, group, or organization in this model.
- Materials in the pilot are shared with a specific student, not published to a catalog.
- Provider scheduling data and platform lesson data stay different records.
- Student-facing feedback is teacher-written.

## Rules still open

- Student segment, age range, and whether a guardian account exists.
- Who creates the booking, and the cancellation and rescheduling policy.
- Whether practice completion gates the next lesson.
- What a feedback note must contain.
- How a student account is created and linked to a profile.

## Related

- [system-context.md](system-context.md)
- [mvp-scope.md](../product/mvp-scope.md)
- [learning-cycle.md](../product/learning-cycle.md)
