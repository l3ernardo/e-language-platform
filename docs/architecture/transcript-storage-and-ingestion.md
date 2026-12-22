# Transcript Storage and Ingestion Architecture

- Status: Proposed for the Transcript Upload POC
- Related product specification: docs/product/proposals/transcript-upload-poc.md
- Related ADRs: ADR-002 (Modular Monolith), ADR-003 (Database and Data Access), ADR-004 (Authentication and Authorization), ADR-005 (File Storage & Media Management), ADR-011 (Security and Data Privacy)

## 1. Context

Teachers currently hold completed lesson transcripts outside the platform (for example, in Notion after Google Meet lessons). The first increment imports a completed transcript file into the existing application and associates it with existing lesson/student/teacher records.

The application is a Next.js modular monolith using PostgreSQL/Prisma and an existing lib/storage abstraction with local and S3 providers. This feature should extend that architecture rather than add a service or a second file-storage implementation.

## 2. Architectural decision proposed

Create a dedicated lib/transcripts module and a dedicated Prisma Transcript model.

Use:
- PostgreSQL for transcript metadata, lifecycle state, checksum, and relational links.
- Existing private storage abstraction for the original file bytes.
- Existing authenticated teacher identity and lesson/booking domain as the source of authorization and student association.
- A Teacher Workspace page for upload and listing.

Do not store the large transcript body in a PostgreSQL text/JSON column. Do not model the transcript as a reusable ManagedAsset.

## 3. Existing domain relationships

Current schema relationships observed in prisma/schema.prisma:

- Student.teacherId optionally links a student to a teacher User.
- Lesson.teacherId links a lesson to its teacher User.
- LessonBooking.lessonId links a booking to a lesson.
- LessonBooking.studentId links a booking to a student.
- LessonBooking has a unique (lessonId, studentId) constraint and a booking status.
- Lesson has kind, status, capacity, schedule, and bookings.
- Lesson has an optional LessonMeeting; the meeting provider currently models Google Meet metadata only.

For this POC, resolve the authenticated teacher from the session, query a lesson owned by that teacher, and resolve exactly one eligible confirmed booking to the Student. Persist all four references on the transcript record if useful for direct querying, but enforce consistency in the service/domain layer and through database constraints where practical.

Do not trust studentId or teacherId supplied by the browser. The client selects a lesson; the server derives the rest.

Group lessons can have multiple bookings. They are excluded from the first POC because a transcript may include several student speakers and there is no agreed speaker-to-student mapping. This exclusion should be revisited when group transcript ingestion is designed.

## 4. Module boundaries

Proposed structure:

    app/
      teacher/
        transcripts/
          page.tsx
          components/
            transcript-upload-form.tsx
            lesson-selector.tsx
            transcript-list.tsx
      api/
        teacher/
          transcripts/
            route.ts
            [transcriptId]/
              route.ts

    lib/
      transcripts/
        transcript-domain.ts
        transcript-service.ts
        transcript-query-service.ts
        transcript-upload-policy.ts
        transcript-storage.ts

Responsibilities:

- app/teacher/transcripts: server-rendered teacher page, upload form, lesson selection and transcript list.
- app/api/teacher/transcripts: authenticated upload and controlled retrieval/download endpoints.
- lib/transcripts/transcript-domain.ts: domain types, status transitions, and pure eligibility rules.
- lib/transcripts/transcript-upload-policy.ts: extension, content type, filename, size and file validation.
- lib/transcripts/transcript-service.ts: orchestration of authorization, lesson/booking resolution, storage, persistence, duplicate handling and compensation.
- lib/transcripts/transcript-query-service.ts: teacher-scoped lesson options and transcript listing.
- lib/transcripts/transcript-storage.ts: narrow adapter over existing lib/storage contracts; do not duplicate provider implementations.

Reuse existing auth/authorization helpers, Prisma client, storage factory/provider, and lesson query services where their contracts fit. Avoid importing Teacher Workspace UI code into the domain module.

## 5. Storage and metadata

Object storage contains the original file bytes. PostgreSQL contains:

- transcript ID;
- lesson, booking, student and teacher foreign keys;
- original filename;
- content type;
- byte size;
- SHA-256 checksum;
- storage provider and server-generated storage key;
- lifecycle status;
- created/uploaded timestamps and audit fields as needed.

The object key must be generated server-side (opaque ID or equivalent), not from a user-controlled path. Store privately and retrieve through an authorized server endpoint or short-lived controlled mechanism. Do not expose storage keys or permanent public URLs.

The exact Prisma relation strategy requires schema validation before migration. In particular, if the model stores lessonId, bookingId, studentId, and teacherId together, ensure the service verifies that the booking belongs to that lesson and student and that the lesson belongs to that teacher. Consider composite foreign keys only if they are compatible with the existing Prisma schema and migration strategy; do not introduce redundant relations without a clear query or integrity benefit.

## 6. Streaming and large-file behavior

The existing ManagedAsset upload implementation is not a drop-in implementation for transcripts: it currently accepts an in-memory Uint8Array and applies a 10 MiB development upload policy. Do not simply increase this limit for large transcript uploads.

Before implementation, inspect the exact lib/storage provider interface and both provider implementations. Select one bounded-memory approach:

1. Server-mediated streaming: stream request bytes through the application while computing byte count and SHA-256, then stream to storage if provider contracts and deployment runtime support it.
2. Direct-to-object-storage upload: issue a short-lived, narrowly scoped upload authorization from the server; upload directly to private object storage; finalize server-side after verifying object size/checksum and lesson authorization.

For local development, ensure the local provider can support the same logical lifecycle. Keep the interface provider-independent.

Do not buffer the entire transcript in application memory. Respect reverse proxy, hosting platform, Next.js route runtime, and request-body limits. The configured maximum size must be explicit and evidence-based.

## 7. Upload lifecycle and consistency

Proposed POC statuses:

- PENDING: metadata record/reservation exists; object not yet verified.
- STORED: object exists and size/checksum have been verified.
- FAILED: upload or finalization failed; safe retry/cleanup is required.

Avoid speculative PROCESSING and PROCESSED statuses until a downstream processor exists.

Object storage and PostgreSQL do not share a transaction. The service must model this explicitly:
1. Authenticate teacher and validate lesson/booking eligibility.
2. Validate file metadata and establish upload identity.
3. Create a pending metadata record or upload reservation.
4. Stream/upload to a generated private key while calculating integrity data.
5. Verify stored object metadata, size and checksum.
6. Mark the record STORED.
7. On failure, record a safe failure state and provide reconciliation/cleanup behavior.

The implementation must handle ambiguous failures (for example, object write succeeded but database finalization failed). Do not blindly delete an object or report success without verifying the current record/object state.

## 8. Idempotency and duplicate handling

Use SHA-256 to identify byte-identical uploads. Decide the uniqueness scope before schema migration (recommended starting point: same checksum for the same lesson booking). Enforce concurrency-safe behavior using a database constraint or transactional reservation where feasible. Return a clear result when the same transcript already exists.

Do not rely only on a pre-insert query, which is vulnerable to concurrent duplicate requests.

## 9. Security boundaries

- Every page, query, upload, and retrieval operation is teacher-authenticated and teacher-scoped.
- The lesson must belong to the authenticated teacher.
- The booking must belong to that lesson and resolve to one eligible student.
- The student association is derived server-side.
- Validate file extension and content independently of the browser-provided MIME type.
- Restrict file size and filenames; never use filename as a storage path.
- Use private storage and controlled download.
- Do not log transcript content or sensitive excerpts.
- Apply rate limiting / upload quotas appropriate to the hosting environment.
- Define retention, deletion, audit, and LGPD controls before production use.
- Malware scanning is not assumed by the current design; production readiness must explicitly address it.

## 10. Observability

Log operational metadata only: transcript ID, lesson ID, teacher ID, byte size, provider, duration, status transition, and a correlation/request ID. Avoid raw transcript text, access tokens, or signed upload URLs in logs.

Track failed uploads and records stuck in PENDING so they can be reconciled.

## 11. Testing strategy

- Pure domain tests for eligible lesson/booking and status transitions.
- Upload policy tests for supported types, empty/oversized files and filenames.
- Storage contract tests for local and S3 providers.
- Integration tests for ownership, booking association, duplicate races, failed writes, failed finalization and retrieval authorization.
- API tests for success and invalid request responses.
- A large-file test that verifies bounded-memory behavior (or validates direct upload flow), not merely a small fixture.

## 12. Consequences

Positive:
- Transcript bytes are kept out of relational database rows.
- Existing student, teacher, lesson, and booking models remain authoritative.
- Existing storage provider implementations are reused.
- The upload workflow is independent of Google Meet and Notion integrations.
- The resulting transcript record can become input to a later AI processing pipeline.

Trade-offs:
- Storage and database consistency needs explicit compensation/reconciliation.
- Streaming/direct-upload support may require changes to the storage abstraction.
- Group lesson support is intentionally deferred.
- Privacy, retention and malware controls remain production gates.

## 13. Decisions still required

- Confirm representative teacher export formats and the configured maximum file size.
- Confirm whether hosting supports server-mediated streaming or requires direct-to-object-storage uploads.
- Finalize duplicate uniqueness scope and idempotency behavior.
- Define retention/deletion and malware-scanning policy.
- Reconcile this proposal with ADR-005 and complete relevant privacy decisions in ADR-011 before production rollout.
