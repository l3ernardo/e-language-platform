# Domain model

- **Status:** Draft — conceptual
- **Date:** 2026-12-03

This model names the records the pilot needs so the learning cycle can be stored and shown. It is not a database schema, an API, or a list of screens. Field-level rules stay in discovery until a product decision closes them.

## Modules

The pilot is one application. These modules are boundaries inside it. See [ADR-002](decisions/ADR-002-modular-monolith-architecture.md).

| Module | Owns | Does not own |
| --- | --- | --- |
| Identity | Users, sign-in, and the teacher or student role | Student academic history |
| Scheduling | First-party teacher availability settings; future bookings, cancellation, rescheduling, and any provider-event link | Lesson history and feedback |
| Academic | Student profiles, lessons, completion, and lesson history | Provider calendar payloads |
| Learning Hub | Materials shared with a student, and assigned practice | Whether a booking is allowed |
| Progress | Teacher-written feedback and the thin progress record the pilot needs | Generated feedback |

Identity, Scheduling, Academic, Learning Hub, and Progress are the candidate areas from the project direction. A module with nothing to do in the pilot stays a boundary, not a built subsystem. Progress in the first version is the feedback the teacher writes and the student reads. It is not an analytics product.

## Records

**User.** A person who can sign in. The platform assigns an application role; a User is not itself an academic Student profile.

**Student profile.** The teacher's academic record of a learner. A profile may be linked to one `STUDENT` User when the teacher provisions an account; the account and academic record remain distinct.

**Availability.** A teacher-owned setting that describes when the teacher is available. The approved Task 008 source of truth is PostgreSQL, as defined in [PDR-0005](../product/decisions/PDR-0005-teacher-availability-source-of-truth.md) and [ADR-014](decisions/ADR-014-teacher-availability.md). Recurring intervals use local wall-clock minutes in a confirmed IANA time zone; date overrides replace the weekly schedule for that local date. Configured availability is not a booking or a guarantee that a slot is bookable.

**Booking.** The agreement that a lesson will happen at a time, including a later cancellation or reschedule. Student booking is outside Task 008 and requires separate approval. A future booking must preserve its absolute scheduled instant; an external event is not itself the booking.

**Lesson.** The educational event for one student and the teacher. It has a time, a meeting link, and a completion state. A lesson refers to a booking. It does not embed the provider's record.

**Lesson history.** What the teacher records when the lesson is done. The exact contents are open.

**Feedback.** Text the teacher writes for one student about learning, associated with a lesson or with the student between lessons. The teacher is the author. The pilot stores no generated draft. Cardinality stays open: one note or several is a product rule, not an architectural one.

**Material.** An artifact the teacher shares with one specific student. Who may see it is an academic permission. Where the bytes are stored is an adapter concern.

**Practice.** Work the teacher assigns to one student after a lesson. The MVP includes it when activities are defined. The model does not require practice to be finished before the next booking. That rule is an unvalidated hypothesis.

**Learning Space.** The student experience: that student's upcoming lesson, meeting link, materials, history, feedback, and practice. It is a view over the records above, not a second copy of them.

## Learning cycle

The current pedagogical framework is Explore → Connect → Reflect → Practise,
as defined by [PDR-0004](../product/decisions/PDR-0004-four-stage-learning-cycle.md).
It does not imply that every stage has an implemented record or feature.

| Stage | Existing or candidate records | Notes |
| --- | --- | --- |
| Explore | Materials or preparation activities, if later approved | Discovery, exposure, and asynchronous preparation |
| Connect | Lesson, meeting link, and lesson history | Live lessons, interaction, and meaningful language use |
| Reflect | Feedback | Reflection and personalized teacher feedback |
| Practise | Practice and related materials | Consolidation and individualized learning activities |

The next lesson begins another Connect stage. Exact records, fields, and
learning evidence remain subject to separate product and technical decisions.

## Rules already fixed

- The initial pilot has one teacher and a handful of students. Availability
  records are teacher-owned so additional teachers can be supported later;
  that does not expand the pilot scope.
- Student account provisioning is teacher-controlled. The optional User link does not replace the academic Student profile.
- Materials in the pilot are shared with a specific student, not published to a catalog.
- Provider scheduling data and platform lesson data stay different records.
- Student-facing feedback is teacher-written.
- Task 008's first-party availability settings are owned by the authenticated
  teacher. ADMIN access to the Teacher Workspace does not grant schedule
  access.
- Weekly intervals are half-open, adjacent intervals are allowed, and
  overlapping or cross-midnight intervals are rejected. An empty date override
  means unavailable all day.
- Changing the configured time zone preserves local dates and wall-clock
  hours while changing their UTC mapping. DST gaps produce no available
  instants; folds may produce two.

## Rules still open

- Student segment, age range, and whether a guardian account exists.
- Who creates the booking, and the cancellation and rescheduling policy.
- Whether practice completion gates the next lesson.
- What a feedback note must contain.

## Related

- [system-context.md](system-context.md)
- [mvp-scope.md](../product/mvp-scope.md)
- [learning-cycle.md](../product/learning-cycle.md)
