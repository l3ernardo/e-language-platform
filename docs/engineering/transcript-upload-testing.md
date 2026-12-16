# Transcript Upload POC — Test Strategy

- Status: Proposed
- Related specification: docs/product/proposals/transcript-upload-poc.md
- Related architecture: docs/architecture/transcript-storage-and-ingestion.md

## 1. Test objectives

Prove that a teacher can upload a completed transcript file and that the application stores the original bytes privately, associates it with the correct existing lesson booking/student/teacher, and enforces authorization and integrity.

This test plan covers ingestion only. It does not cover meeting capture, transcription generation, AI analysis, or student-facing publication.

## 2. Unit tests

### Lesson and booking eligibility
- Lesson belongs to the authenticated teacher.
- Lesson is completed.
- Lesson kind is supported by the initial POC.
- Exactly one eligible confirmed booking exists.
- No booking, multiple eligible bookings, cancelled booking, or foreign-teacher lesson is rejected.
- Student association is derived from the booking, not client input.

### Upload policy
- Accept .txt and .md.
- Reject unsupported extension and mismatched content type/signature where applicable.
- Reject empty files.
- Reject files over the configured maximum.
- Reject path traversal, control characters, and invalid/overlong filenames.
- Do not treat browser MIME metadata as authoritative.

### Domain lifecycle
- Valid transitions: PENDING -> STORED and PENDING -> FAILED.
- Invalid transitions are rejected.
- A failed upload cannot be retrieved as a stored transcript.

## 3. Storage contract tests

Run against local and S3 provider implementations where test infrastructure permits.

- Stream a file and preserve exact bytes.
- Compute and verify byte count.
- Compute and verify SHA-256.
- Reject a size mismatch.
- Reject a checksum mismatch.
- Reject attempts to retrieve an object under the wrong key/owner.
- Verify private object behavior; no public URL is created.
- Verify cleanup/reconciliation behavior for abandoned pending uploads.

## 4. API and integration tests

### Successful upload
- Authenticated teacher submits a supported transcript for an eligible lesson.
- API resolves the booking and student.
- Object is stored privately.
- Metadata is persisted and marked STORED.
- Response contains safe metadata only, not raw content or storage key.

### Authentication and authorization
- Unauthenticated caller is rejected.
- Student role cannot use the teacher upload endpoint.
- Teacher cannot upload against another teacher's lesson.
- Teacher cannot retrieve another teacher's transcript.
- Client-supplied teacherId/studentId cannot override server-resolved relationships.

### Invalid requests
- Missing lesson identifier.
- Unknown lesson.
- Lesson not completed.
- Lesson has no eligible booking.
- Lesson has multiple eligible bookings.
- Empty or unsupported file.
- File exceeds configured maximum.
- Malformed filename/content type.

### Duplicate and concurrency
- Re-uploading identical bytes for the same lesson booking returns deterministic duplicate behavior.
- Same bytes for a different lesson follow the documented uniqueness scope.
- Concurrent duplicate requests cannot create multiple active transcript records.
- Idempotent retry after a timeout returns the existing result or safely resumes finalization.

### Failure handling
- Storage write fails before object creation.
- Storage write reports ambiguous failure.
- Object write succeeds but database finalization fails.
- Database reservation fails before upload.
- Integrity verification fails.
- Cleanup fails and reconciliation can identify the pending/failed record.
- No failed path returns a success response.

### Retrieval
- Owning teacher can download exact original bytes.
- Other teacher cannot download.
- Unknown or non-STORED transcript is not downloadable.
- Filename is safely encoded in download response headers.

## 5. Large-file and performance tests

- Use representative transcript files from the expected teacher workflow, with sensitive content replaced by synthetic data.
- Test near the configured maximum file size.
- Verify the upload path does not buffer the complete file in Node.js application memory.
- Verify request/proxy/runtime limits in the actual deployment target.
- Verify cancellation and client disconnect behavior.
- Verify storage checksum and size under streaming.
- Record upload duration and memory behavior for the test environment.

The maximum file size must be chosen from real export samples and deployment constraints, not guessed in this document.

## 6. UI tests

- Teacher sees only eligible lessons they own.
- Selecting a lesson displays the correct student.
- File picker advertises only supported formats.
- Pending, success, validation error, duplicate, and server failure states are accessible and understandable.
- Transcript list is teacher-scoped.
- Download is available only for stored transcripts.
- Keyboard and screen-reader interaction works for lesson selection and upload.

## 7. Security and privacy checks

- No transcript content is written to logs.
- Storage keys and permanent object URLs are not exposed to the client.
- Download requires server authorization.
- Filename cannot influence storage path.
- Rate limiting and quotas are applied or documented as a production requirement.
- Retention/deletion and LGPD requirements are reviewed before real student data is used in production.
- Malware scanning status and limitations are explicit.

## 8. Exit criteria

The POC is ready for review when all critical unit, integration, storage, authorization, duplicate, and retrieval tests pass; large-file behavior is demonstrated in the target runtime; and no known path allows unauthorized access or false upload success.
