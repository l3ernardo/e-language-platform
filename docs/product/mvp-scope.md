MVP scope

Status: proposed — workflows and acceptance criteria still to be defined

The first version is a pilot with one teacher and approximately 3–4 private online students. It is validated by real use, once students and the teacher can work in one place between live lessons.

Teacher workspace

- Teacher authentication.
- Create and manage student profiles.
- View the teaching schedule.
- Manage teacher-owned availability in PostgreSQL, as approved by
  [PDR-0005](decisions/PDR-0005-teacher-availability-source-of-truth.md).
- View scheduled lessons.
- Record lesson completion.
- Share materials with a specific student.

Student Learning Space

- Student authentication.
- Individual student dashboard.
- Upcoming lesson information.
- Link to join the online lesson.
- Access to teacher-provided materials.
- Basic lesson history.
- Basic teacher feedback or observations.

Scheduling and online lessons

- Configure teacher-owned availability in the platform, as approved by
  [PDR-0005](decisions/PDR-0005-teacher-availability-source-of-truth.md).
- Make lesson availability discoverable after a separate booking decision.
- Allow lessons to be booked.
- Define cancellation and rescheduling rules.
- Send basic booking notifications.
- Provide an online meeting link.

Task 008 stores configured availability in PostgreSQL and does not implement
booking or external calendar synchronization. A scheduling service, calendar,
or video-conferencing integration may be considered later. Confirm any
provider's capabilities, plan limits, and integration options before
committing. Provider records stay separate from the platform's educational
records.

The platform should own the student experience and the learning records that create product value, and grow that ownership over time.

Out of scope for the initial MVP

Unless discovery shows a critical need, the first version excludes:

- AI tutor or AI-powered learning features.
- Advanced gamification.
- A full learning management system (LMS).
- A proprietary video-conferencing system.
- A marketplace of teachers.
- Multi-school administration.
- SaaS tenant management, subscriptions, or billing.
- Complex financial or school-management modules.
- Native mobile applications.
- Advanced learning analytics.
- Full Kids, Teens, and Professionals program experiences.

These remain possible later capabilities. A later phase can adopt one after the pilot validates the core cycle in [learning-cycle.md](learning-cycle.md).
