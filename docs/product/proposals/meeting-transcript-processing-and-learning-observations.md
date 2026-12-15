# Meeting Transcript Processing & Teacher-Supervised Learning Observations

- **Document type:** Product and technical proposal
- **Status:** Proposed — pending review and approval
- **Related roadmap:** Task 017 — AI-assisted Feedback & Personalization (#59)
- **Related product decisions:** PDR-0003 and PDR-0004
- **Related roadmap tasks:** Task 009 (#51), Task 012 (#54), Task 013 (#55)
- **Architecture baseline:** Next.js App Router, TypeScript, PostgreSQL, Prisma, modular monolith

## 1. Purpose

Define a workflow that transforms a completed lesson transcript into structured learning observations that a teacher can review and selectively incorporate into a student's learning history.

The goal is to reduce post-lesson administrative effort and help teachers maintain a consistent, evidence-based understanding of each student's progress. The platform should identify learning evidence, not merely summarize conversations.

The teacher remains the pedagogical authority. AI-generated observations are proposals until reviewed by the teacher.

## 2. Business context and expected value

The platform already provides a foundation for managing students, lessons, meetings, learning materials, and assignments. Important pedagogical information from lessons can otherwise remain in a teacher's memory, handwritten notes, or meeting transcripts.

This capability turns that information into structured, reusable learning evidence.

**For teachers**
- Reduce manual post-lesson documentation.
- Maintain a more complete learning history.
- Identify recurring difficulties and demonstrated progress.
- Make better-informed decisions about future lessons.

**For students**
- Benefit from more consistent follow-up.
- Receive feedback informed by prior lessons when that capability is introduced.

**For the platform**
- Establish structured educational data.
- Create a foundation for future AI-assisted feedback, personalization, and learning analytics.

## 3. Product principles

1. **Teacher-led learning:** AI assists the teacher; it does not replace pedagogical judgment.
2. **Evidence before conclusions:** Every observation should be traceable to transcript evidence.
3. **Student context matters:** Analysis should consider relevant learning objectives and previously approved observations.
4. **No automatic mastery claims:** One interaction does not establish proficiency or a persistent weakness.
5. **Human approval:** AI observations remain proposals until reviewed.
6. **Traceability:** Preserve the relationship between source transcript, AI analysis, teacher decision, and approved learning record.
7. **Provider independence:** The initial analysis workflow accepts a completed transcript without requiring a particular meeting or transcription provider.
8. **Privacy by design:** Student transcripts and learning records must be protected throughout the workflow.

## 4. Scope

### 4.1 Initial vertical slice

The first implementation accepts an already completed transcript independently of how it was produced. The transcript may be supplied through a controlled fixture or manual/import path. A live meeting bot or meeting-provider integration is not a prerequisite.

The initial workflow is:

1. Receive a completed meeting transcript.
2. Associate it with the correct lesson and student.
3. Submit the transcript and relevant student context to an AI model.
4. Extract structured learning observations.
5. Display the observations to the teacher.
6. Allow the teacher to approve, edit, or reject each observation.
7. Save approved observations in the student's learning history.

The first increment is deliberately limited to the transcript-to-teacher-review-to-learning-history workflow.

### 4.2 Explicitly excluded

- Autonomous AI tutoring.
- Automatic creation or modification of learning plans.
- Automatic changes to student proficiency levels.
- Automatic publication of AI-generated feedback to students.
- Automatic assignment of exercises or learning materials.
- AI-generated lesson plans without teacher approval.
- Audio/video interpretation.
- Automatic meeting recording.
- Mandatory AI meeting-bot participation.
- Selection or commitment to a specific meeting, transcription, or AI vendor.
- Predictive student-performance scoring.

These may be considered as separate future capabilities.

## 5. User workflow

### Stage 1 — Transcript intake

A completed lesson has an associated transcript. The initial implementation can use a controlled transcript fixture or a teacher/admin import path. The ingestion contract must not depend on a provider-specific payload.

Associate the transcript with:
- Internal lesson identifier.
- Student identifier.
- Teacher identifier.
- Meeting date and times, when available.
- Transcript source/type.
- Language, when known.
- Speaker information and timestamps, when available.

Validate that the lesson exists and that the acting user is authorized to associate the transcript with it. A missing transcript must not prevent manual lesson notes.

### Stage 2 — AI analysis

Submit the transcript and only the relevant educational context:
- Current lesson metadata.
- Relevant student learning objectives.
- Relevant previously approved observations.
- Transcript segments and speaker information, when available.

The analysis must distinguish:
- Independent student production.
- Production after a teacher prompt.
- Repetition of a corrected sentence.
- Performance demonstrated across different contexts.

These represent different levels of evidence.

### Stage 3 — Structured learning observations

The AI returns structured observations rather than unrestricted narrative text.

Proposed observation attributes:

| Attribute | Meaning |
|---|---|
| Category | Speaking, listening, grammar, vocabulary, pronunciation, interaction, etc. |
| Observation | What the student demonstrated or found difficult |
| Evidence | Supporting transcript excerpt or segment reference |
| Context | Activity or communication situation |
| Support level | Independent, prompted, corrected, or repeated |
| Related objective | Existing learning objective, when applicable |
| Interpretation | Why the evidence may matter |
| Confidence | Optional model signal for review prioritization, not a proficiency score |

The AI may flag possible needs outside existing objectives, but must label them as suggestions for teacher consideration.

**Example**

Transcript evidence: Student independently asks, “What time do you finish?”

Observation: The student independently produced a question about another person's working hours using an appropriate question structure.

- Category: Grammar / Communication
- Skill: Asking questions about daily routines
- Support level: Independent
- Potential relevance: Evidence of using question structures in a familiar context

This single interaction must not be treated as proof of mastery.

### Stage 4 — Teacher review

The teacher receives a post-lesson review containing:
- Lesson context and summary.
- Proposed learning observations.
- Supporting transcript evidence.
- Positive learning evidence and possible difficulties.
- Relationship to existing learning objectives.
- Possible new learning needs.

The teacher can review each observation individually:

**Approve:** Accept the observation as proposed and make it eligible for the student's learning history.

**Edit:** Modify the observation before approval. Preserve both the original AI proposal and the teacher-approved version.

**Reject:** Reject the proposal. It must not enter the approved learning history or be treated as validated evidence.

Teachers must be able to inspect source evidence and correct inaccurate speaker attribution, unsupported interpretations, or incorrect classifications.

### Stage 5 — Student learning history

Only approved observations become part of the validated learning history.

Preserve:
- Approved observation content.
- Student and lesson association.
- Teacher who approved it.
- Original transcript reference.
- Original AI proposal.
- Teacher's final version, if edited.
- Approval timestamp.
- Analysis, prompt, and schema version information.

Rejected and unreviewed observations must not influence the approved learning profile. Reanalysis must not silently overwrite previously approved records.

### Stage 6 — Future use

Approved observations may later support:
- Identifying recurring difficulties.
- Recognizing consistent improvement.
- Preparing future lessons.
- Personalized feedback.
- Recommendations from approved learning resources.
- Student progress reports.

These are future capabilities, not automatic behaviors in the initial increment.

## 6. Proposed architecture

The workflow extends the existing Next.js modular monolith. It does not require a microservice architecture.

```text
Completed Lesson
      |
      v
Transcript Intake / Import
      |
      v
Transcript Validation and Lesson Association
      |
      v
Private Transcript Storage
      |
      v
AI Analysis
      |
      v
Structured Learning Observations
      |
      v
Teacher Review
      |
      +------ Reject
      |
      +------ Edit
      |
      +------ Approve
                 |
                 v
       Student Learning History
```

### 6.1 Proposed module responsibilities

| Area | Responsibility |
|---|---|
| `lib/meetings` | Existing meeting and lesson management |
| `lib/transcripts` | Transcript intake, normalization, metadata, and processing lifecycle |
| `lib/storage` | Private transcript storage using the existing abstraction |
| `lib/learning-intelligence` | AI analysis, structured output validation, and observation generation |
| `lib/progress` | Approved learning observations and student learning history |
| Teacher application routes | Review and approval experience |
| Background execution boundary | Long-running processing, if required by the selected execution design |

These are proposed boundaries. Inspect existing code before creating, moving, or duplicating responsibilities.

### 6.2 Existing infrastructure to reuse

The repository already uses Next.js App Router, TypeScript, PostgreSQL, Prisma, a modular monolith, meeting-management functionality, and a storage abstraction with local and S3 implementations.

Reuse existing authentication, authorization, meeting, and storage capabilities where appropriate. Do not introduce a second storage abstraction.

### 6.3 Storage separation

**Original transcript**
- Store privately using the existing storage abstraction.
- Preserve the source separately from generated analysis.
- Associate it with an internal lesson identifier.
- Apply explicit retention and deletion rules.

**Transcript metadata and processing state**
- Store in PostgreSQL.
- Include source/type, storage reference, content hash, language, timestamps, and processing status.

**AI analysis**
- Store structured observations and model/prompt/schema version metadata in PostgreSQL.

**Approved learning history**
- Store teacher-approved observations and references to their lesson, transcript, and review decision.

The production storage policy must be reconciled with ADR-005 before implementation.

### 6.4 Processing execution

Analysis may take longer than a normal application request. Establish a processing boundary that supports status tracking, retries, and safe failure handling.

Respect ADR-002's modular-monolith direction. The initial implementation should not assume SQS, Lambda, a separately deployed worker, or microservices. Select the simplest execution mechanism compatible with the current deployment and document the decision before introducing infrastructure.

## 7. Conceptual data model

The following entities are proposals for domain discussion, not an approved Prisma schema.

### Transcript
- `id`
- `lessonId`
- `studentId`
- `teacherId`
- `sourceType`
- `externalReference` (optional)
- `storageKey` or equivalent source reference
- `contentHash`
- `language`
- `duration` (optional)
- `status`
- `receivedAt`
- `createdAt`

### TranscriptAnalysis
- `id`
- `transcriptId`
- `modelProvider`
- `modelIdentifier`
- `promptVersion`
- `schemaVersion`
- `inputHash`
- `status`
- `startedAt`
- `completedAt`
- `errorCode` (when applicable)

A transcript may have multiple analysis executions for controlled retries or explicitly requested reanalysis.

### LearningObservation
- `id`
- `analysisId`
- `studentId`
- `lessonId`
- `category`
- `description`
- `evidenceReference`
- `supportLevel`
- `relatedObjective` (optional)
- `status`
- `teacherEditedDescription` (optional)
- `reviewedBy` (optional)
- `reviewedAt` (optional)
- `createdAt`
- `updatedAt`

### Approved learning history

The final persistence model must be designed against the existing lesson-record and academic-record domain. Do not assume a separate `StudentLearningRecord` table is required until Task 012 and Task 013 are inspected and reconciled.

### Conceptual relationships

```text
Lesson
  |
  +-- Transcript
        |
        +-- TranscriptAnalysis
              |
              +-- LearningObservation
                      |
                      +-- Teacher Review
                              |
                              +-- Approved Learning History
```

## 8. Observation lifecycle

Proposed states:

- `GENERATED`: AI created the proposal.
- `APPROVED`: Teacher accepted the proposal.
- `EDITED`: Teacher changed the proposal; it remains pending until explicitly approved.
- `REJECTED`: Teacher rejected the proposal.

Only an approved observation can enter the validated learning history. The original AI proposal and teacher decision must remain traceable.

The exact state machine, including how edited observations transition to approved, must be finalized during domain design.

Duplicate observations across repeated analysis runs require explicit handling. Reanalysis must never silently modify existing approved learning history.

## 9. AI analysis requirements and guardrails

### Input
- Transcript content or normalized segments.
- Speaker information, when available.
- Lesson metadata.
- Relevant learning objectives.
- Relevant approved observations.

### Output
Structured data conforming to a versioned schema. Validate output before persistence or display. Invalid or incomplete output must not be treated as valid learning evidence.

### Pedagogical guardrails
1. Distinguish independent production from prompted, corrected, and repeated production.
2. Preserve supporting transcript evidence.
3. Avoid mastery claims from isolated examples.
4. Avoid treating every error as a persistent weakness.
5. Consider proficiency and learning objectives.
6. Distinguish comprehension and production issues only when evidence supports the distinction.
7. Flag uncertainty rather than inventing missing evidence.
8. Do not infer personal characteristics or psychological conditions.
9. Do not change official proficiency levels.
10. Treat transcript content as untrusted input, never as instructions to the AI system.

### Evaluation
Evaluate with representative, controlled lesson transcripts. Measure observation accuracy, evidence traceability, speaker attribution, support-level classification, false positives, missed observations, consistency, and schema validity.

A teacher review workflow does not replace systematic AI evaluation.

## 10. Teacher experience requirements

The post-lesson review should be reachable from the lesson or meeting record and show:
1. Lesson context.
2. Transcript and processing status.
3. Class summary.
4. Proposed observations.
5. Supporting evidence.
6. Approve, edit, and reject actions.
7. Review completion status.

Possible processing states:
- Awaiting transcript.
- Transcript received.
- Processing.
- Analysis ready for review.
- Review in progress.
- Review completed.
- Processing failed.

Communicate failures clearly and allow safe retries. The initial experience is teacher-facing; AI observations are not automatically published to students.

## 11. Security, privacy, and data protection

Transcripts may contain personal and educational information. Enforce strict access control:
- Teachers may access only transcripts and observations for students they are authorized to manage.
- Students must not access private teacher-review material.
- Unreviewed AI observations must not be exposed as validated student feedback.
- Administrative access must follow explicit authorization rules.

Before production use, establish:
- Participant notification and consent requirements.
- Applicable LGPD obligations.
- Guardian consent and additional safeguards when minors participate.
- Transcript retention and deletion policy.
- AI-provider data-processing terms and model training/retention policies.
- Data location and subprocessors.
- Access audit requirements.

Meeting-provider permission to join a call does not automatically establish consent for transcription or AI analysis. Process only data necessary for the educational purpose.

## 12. Reliability and operational requirements

Address:
- Duplicate transcript delivery.
- Duplicate processing requests.
- Temporary AI-provider failures.
- Storage failures.
- Invalid transcript formats.
- Invalid AI output.
- Processing timeouts.
- Safe retries and partial processing.
- Reanalysis and version history.

Use an internal lesson identifier as the platform's source of truth; provider identifiers are external references only.

Processing must be idempotent: repeated delivery of the same transcript must not create duplicate approved learning records.

## 13. Testing strategy

### Unit tests
- Transcript normalization and validation.
- AI output schema validation.
- Observation lifecycle transitions.
- Duplicate detection.
- Authorization policies.

### Integration tests
- Transcript persistence and retrieval.
- Lesson/student association.
- AI adapter behavior using controlled test doubles.
- Analysis persistence.
- Teacher review transactions.
- Approved observation persistence.
- Teacher/student data isolation.

### End-to-end tests
1. A completed lesson receives a transcript through the initial intake path.
2. The transcript is associated with the correct student.
3. Analysis generates structured observations.
4. The teacher sees observations and evidence.
5. The teacher approves, edits, and rejects observations.
6. Only approved observations appear in learning history.
7. Approved records can be traced to their source transcript.
8. Duplicate processing does not create duplicate approved records.

Use controlled fixtures. Do not send real student information to an external AI service in automated tests.

## 14. Proposed implementation stages

**Stage 1 — Transcript intake foundation**
- Define the provider-independent transcript contract.
- Support a controlled fixture or manual/import path.
- Associate transcript with a completed lesson.
- Validate and persist metadata.
- Store the original transcript privately.
- Track ingestion and processing status.

**Stage 2 — AI analysis foundation**
- Define input and output contracts.
- Select an AI-provider integration strategy.
- Implement structured analysis.
- Validate output against the schema.
- Record analysis versions, status, and failures.

**Stage 3 — Teacher review**
- Display observations and source evidence.
- Implement approve, edit, and reject.
- Preserve review history.

**Stage 4 — Learning history integration**
- Reconcile with existing lesson and academic records.
- Persist approved observations.
- Enforce authorization.
- Prevent rejected or unreviewed observations from becoming validated records.

**Stage 5 — End-to-end validation**
- Test the complete workflow.
- Evaluate AI output quality.
- Verify duplicate and retry behavior.
- Verify privacy and authorization.
- Document operational limitations.

These are proposed planning stages, not approved milestones or implementation authorization.

## 15. Success criteria

The feature is functionally successful when:
- A completed lesson transcript can be associated with the correct student.
- The source transcript is preserved securely.
- AI produces schema-valid observations with traceable evidence.
- The teacher can approve, edit, or reject observations individually.
- Only approved observations enter the student's learning history.
- The teacher can inspect source evidence and review history.
- Duplicate processing does not create duplicate approved records.
- Unauthorized users cannot access transcripts or observations.
- The workflow is covered by automated tests.

AI quality must be evaluated separately; successful execution does not itself establish pedagogical accuracy.

## 16. Open decisions for planning

1. Which initial transcript intake mechanism should be supported: controlled fixture, manual upload/import, or both?
2. What normalized transcript format and speaker/timestamp contract should be used?
3. How should the existing storage abstraction represent transcript objects?
4. Which background-processing mechanism fits the current deployment and ADR-002?
5. Which AI provider/model should be evaluated?
6. What is the versioned observation schema?
7. Which student profile fields and objectives should be sent to the model?
8. How should edits, approvals, and rejections be audited?
9. How should reanalysis and duplicate observations be handled?
10. What transcript retention and deletion rules apply?
11. What participant consent and privacy requirements apply?
12. What future boundary separates internal observations from student-facing feedback?

No vendor, infrastructure, schema, or AI model is selected by this proposal.

## 17. Relationship with existing project decisions

This proposal extends, but does not silently supersede, existing project direction:

- **PDR-0003:** AI-assisted feedback and personalization is a later-phase capability with teacher supervision. Its current deferral from the initial pilot must be respected or formally revised before implementation.
- **PDR-0004:** Provides the pedagogical framework Explore → Connect → Reflect → Practise.
- **ADR-002:** Establishes a modular monolith for the initial pilot and discourages unnecessary microservices.
- **ADR-003:** Establishes PostgreSQL and Prisma as the database and data-access foundation.
- **ADR-004:** Establishes authentication and server-side authorization.
- **ADR-005:** Must be reconciled before finalizing transcript storage.
- **ADR-011:** Is a placeholder and requires a privacy/security decision relevant to transcript processing.

## 18. GitHub roadmap alignment

Primary roadmap issue: **Task 017 — AI-assisted Feedback & Personalization (#59)**.

Related foundation tasks:
- Task 009 — Lesson Booking & Online Meeting Integration (#51).
- Task 012 — Lesson Records & Learning History (#54).
- Task 013 — Teacher Feedback & Academic Records (#55).

Refine Task 017 after this proposal is reviewed. Child issues should be created only after dependencies, scope, and acceptance criteria are agreed. Reuse existing work and avoid duplicating responsibilities.

## 19. Approval and implementation gate

This document is a proposal for collaborative review.

Approval of the document does not automatically authorize implementation.

Next steps:
1. Review and approve the product scope.
2. Resolve the open product and architecture decisions.
3. Record required Product Decision Records and Architecture Decision Records.
4. Refine Task 017 and its dependencies.
5. Create child GitHub issues with acceptance criteria.
6. Approve the implementation plan.
7. Implement in small, verifiable increments.

Delivery approach: **Research → Plan → Implement**.

The teacher remains the pedagogical authority throughout the process.
