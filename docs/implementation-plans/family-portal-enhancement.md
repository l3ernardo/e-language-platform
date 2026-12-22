# Family Portal Enhancement — Implementation Notes

- Branch: feature/family-portal-enhancement
- Base: main
- Status: Initial foundation slice prepared for validation

## Implemented in this branch

- Reuses the existing authenticated parent role and active GuardianStudent relationship query.
- Adds a learner selector that only lists students returned by the authenticated guardian-scoped query. A query-string student ID is matched against that list and is never used as an independent authorization input.
- Updates the Family Portal identity and adds Overview, Progress, Attendance, and Feedback & Reports navigation.
- Adds Current Focus and teacher name to the parent-safe student projection.
- Displays the latest published class feedback on Overview.
- Adds Feedback & Reports with four records by default and View more / Show less for older published feedback.
- Adds a Progress view based on existing learning profile and published feedback evidence.
- Adds the next confirmed, published live class where one exists.
- Adds field-permission tests for parent Current Focus visibility and private/internal data exclusion.

## Explicit data-model gaps

The current schema does not contain an attendance event/status per student booking. Booking status is not an attendance status, so attendance rates and absence counts are deliberately not inferred.

The current schema also does not expose published Learning Snapshot, Progress Review, Learning Report, or Learning Year in Review entities. The UI does not fabricate these documents; the report area communicates that they are unavailable in current academic records.

Family Meetings, Learning at Home curation, and Family Updates need their own product/data contracts and are not simulated with unrelated lesson bookings or assessment records.

## Security

Every page resolves the current parent through requireParentWorkspaceAccess, then obtains learners from the parent module. The Prisma reader scopes its query to guardianUserId and status ACTIVE. A requested learner is selected only from that already-authorized result set. The reader selects only the five persisted published feedback fields and never selects transcripts, AI artifacts, or private teacher notes.

## Validation still required

Run the repository validation pipeline in an environment with the project's configured PostgreSQL database and required environment variables:

- npm run db:validate
- npm run db:generate
- npm run typecheck
- npm run lint
- npm test
- npm run test:integration
- npm run build

This branch was authored through GitHub's repository API; those local commands have not been executed in this environment.
