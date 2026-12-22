# Teacher Transcript Upload POC

- Status: Proposed for implementation
- Related proposal: Meeting Transcript Processing and Learning Observations
- Related roadmap: Task 017 (#59), Lesson Records & Learning History (#54), Teacher Feedback & Academic Records (#55)

## 1. Purpose

Allow a teacher to upload a completed lesson transcript that they currently export or copy from an external workflow (for example, a transcript prepared in Notion after a Google Meet class) into the E-Language Platform.

The platform preserves the original transcript file in private file storage and records its association with the existing lesson, booking, student, and teacher. This is the first foundation for a later learning-analysis workflow.

## 2. Current workflow and problem

Teachers currently conduct lessons using Google Meet and prepare/save call transcripts in Notion. The teacher subsequently needs to bring that completed transcript into the platform so it can become part of the student's lesson record and, in a later increment, be processed by Learning Intelligence.

This POC moves transcript storage and lesson association into the application. It does not move the live meeting or transcription process into the application.

## 3. Goals

- Provide a teacher-facing transcript upload page in the Teacher Workspace.
- Let the authenticated teacher select an eligible existing lesson.
- Derive teacher and student association from trusted application records, not client-supplied identity claims.
- Preserve the uploaded original file without rewriting its content.
- Store file bytes in the existing private storage abstraction.
- Store searchable metadata and domain relationships in PostgreSQL through Prisma.
- Provide a teacher-owned transcript list and controlled retrieval/download.
- Make upload failures, duplicate submissions, and authorization failures safe and observable.

## 4. Non-goals

- Joining Google Meet, Zoom, or another meeting provider.
- Recording meetings or generating transcripts.
- Notion API integration or automatic Notion synchronization.
- AI analysis, learning observations, proficiency scoring, or learning-plan updates.
- Teacher review/approval of AI observations.
- Student-facing transcript access or publication.
- Group-call speaker diarization or mapping speakers to multiple students.
- A general-purpose replacement for the existing Content Library / ManagedAsset feature.

## 5. Teacher workflow

1. Teacher opens the Transcripts area in the Teacher Workspace.
2. Teacher selects an eligible completed lesson from lessons they are authorized to manage.
3. The application displays the lesson date/title and the student resolved from its booking.
4. Teacher selects a transcript file and submits it.
5. The application validates the file and lesson association, stores the original file privately, and records metadata.
6. The page confirms success and displays the transcript in the teacher's transcript list.
7. Teacher can retrieve/download a transcript only when authorized.

For this POC, the lesson must resolve unambiguously to one student booking. Group lessons are excluded until the product defines how a transcript can represent multiple students and map speakers to them. This is a POC constraint, not a permanent domain limitation.

## 6. Initial file support

- Accept plain text and Markdown exports (.txt and .md) for the first increment.
- Preserve the original bytes and original filename. Do not normalize, summarize, or transform transcript content during upload.
- Do not assume a small file limit. The implementation must use bounded-memory/streaming techniques and an explicit configurable maximum size.
- Before finalizing the maximum size, measure representative transcript exports from teachers and confirm the deployment platform's request/body limits.
- Reject empty files, unsupported extensions/content types, invalid filenames, and files exceeding the configured limit.
- Do not trust browser-provided MIME type or filename as the sole validation mechanism.

If actual Notion exports are PDF or another format, support should be added based on representative samples before production use. The original-file preservation requirement remains.

## 7. Domain association and authorization

The upload is initiated by an authenticated teacher. The server must:

- Resolve the teacher from the authenticated session.
- Query the selected lesson with its teacher relationship and booking records.
- Confirm the lesson belongs to the authenticated teacher.
- Confirm the lesson is eligible for transcript upload (initially completed).
- Resolve exactly one eligible/confirmed booking and its existing Student record.
- Confirm the Student is associated with the lesson booking and is within the teacher's authorized scope.
- Derive and persist teacher, lesson, booking, and student references from these server-side records.

The client must not be allowed to choose arbitrary teacherId or studentId values. A supplied lesson ID is only a selector; it is never proof of authorization.

The existing Student, User (teacher), Lesson, and LessonBooking models remain the source of truth. This feature must not create duplicate teacher/student entities or overload StudentTeacherNote.

## 8. Teacher experience and routes

- Add a Transcripts entry to the existing Teacher Workspace navigation.
- Add a page at /teacher/transcripts containing:
  - eligible lesson selector;
  - selected lesson and student confirmation;
  - transcript file picker and upload state;
  - clear success/error feedback;
  - list of transcripts uploaded by the current teacher;
  - controlled download action.
- Keep the page server-authorized. All API/service operations must repeat authorization checks; hiding UI is not authorization.
- Do not expose storage keys or public object URLs to the browser.

## 9. Data and file storage

- Raw transcript bytes live in the existing private storage abstraction (local provider for local development; configured private object storage for deployed environments).
- PostgreSQL stores transcript metadata, relationships, lifecycle status, checksum, and storage provider/key.
- Use SHA-256 to verify integrity and support duplicate detection.
- The database stores metadata, not the large transcript body.
- The storage key is generated by the server and is not derived directly from an untrusted filename.
- Storage objects must not be publicly readable.

The proposed dedicated Transcript domain record is separate from ManagedAsset. ManagedAsset represents reusable teacher content assets and is coupled to Content Library concepts. A transcript is lesson evidence tied to a lesson booking and student. Reuse the storage provider contracts, not the ManagedAsset domain model.

## 10. Lifecycle

Initial lifecycle:

- PENDING: metadata reservation exists; storage is not yet verified.
- STORED: original object has been written and integrity verified; available to authorized teacher.
- FAILED: upload/storage finalization failed and requires safe retry or cleanup.

Do not include PROCESSING or PROCESSED in the POC unless an actual processing consumer is implemented. Those states belong to a later analysis lifecycle and should not be speculative state in this first increment.

A failed or interrupted upload must not be reported as successful. Database and object storage are not one transaction; design explicit compensation/reconciliation behavior and avoid deleting an object after an ambiguous failure without verifying ownership and state.

## 11. Duplicate and retry behavior

- Calculate SHA-256 while streaming the upload.
- Define duplicate semantics within the same lesson/booking and teacher scope. A repeated submission of the same file should not silently create multiple active transcript records.
- Return a clear, non-sensitive conflict or existing-record response for duplicates.
- Use an idempotency mechanism or a deterministic uniqueness rule where appropriate; document the chosen scope before implementation.
- Ensure concurrent duplicate submissions cannot bypass the rule.

## 12. Security and privacy

- Require an authenticated teacher session and server-side ownership checks.
- Restrict retrieval/download to the owning teacher and authorized lesson scope.
- Validate extension, content type/signature where applicable, size, and filename.
- Use private storage and server-generated storage keys.
- Avoid transcript contents, credentials, or sensitive personal information in application logs.
- Define retention and deletion behavior before production rollout.
- Treat transcripts as personal data. Review applicable LGPD obligations, participant notice/consent, access, retention, and deletion with the product owner before using real student transcripts in production.
- Malware scanning is not assumed to exist; document this limitation and decide whether it is required before production.

## 13. Acceptance criteria

- [ ] A teacher can access /teacher/transcripts and cannot access another teacher's transcript records.
- [ ] The page lists only lessons eligible for that teacher and the initial one-student POC.
- [ ] Selecting a lesson displays the student resolved from its booking.
- [ ] A valid .txt or .md transcript can be uploaded without buffering the entire file in application memory.
- [ ] Original file bytes and filename are preserved.
- [ ] Transcript metadata is persisted in PostgreSQL and linked to the correct Lesson, LessonBooking, Student, and teacher.
- [ ] Storage uses the existing private storage abstraction; no public URL or storage key is exposed.
- [ ] SHA-256 and size are verified.
- [ ] Empty, unsupported, oversized, unauthorized, and invalid lesson submissions are rejected.
- [ ] Duplicate and concurrent retry behavior is deterministic.
- [ ] Interrupted storage/database operations do not produce a false success or orphaned, untracked object without a reconciliation path.
- [ ] Authorized teacher can download the original transcript; unauthorized users cannot.
- [ ] Automated tests cover domain rules, upload validation, authorization, storage failures, and API behavior.
- [ ] No AI analysis or student-facing publication occurs.

## 14. Open decisions before production

1. Representative transcript formats and realistic maximum file size.
2. Hosting/runtime request limits and whether direct-to-object-storage upload is required for production-scale files.
3. Exact duplicate policy (same checksum within lesson, booking, or teacher).
4. Retention/deletion policy and LGPD review.
5. Malware scanning requirements.
6. Whether group lessons are supported in a later increment.

## 15. Implementation gate

This document authorizes planning and implementation of the transcript-upload POC only. It does not authorize live meeting integration, AI analysis, changes to student proficiency/learning plans, or student-facing access. Those require separate scope and review.
