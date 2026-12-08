
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";
import { StudentForm } from "../student-form";

import { ProvisionAccountButton } from "../provision-account-button";

import { StudentInvitationButton } from "../student-invitation-button";
import { listStudentAssignments } from "@/lib/assignments/assignment-query-service";
import { StudentAssignmentSummary } from "../components/student-assignment-summary";
import { StudentAssignmentList } from "../components/student-assignment-list";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;
};

async function StudentProfileContent({
  params,
}: PageProps) {
  const { studentId } = await params;

  const student = await getStudent(studentId);

  if (!student) {
    notFound();
  }

  const assignmentResult =
    await listStudentAssignments({
      studentId,
    });

  return (
    <div className="space-y-6">
      <Link
        href="/teacher/students"
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to students
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">
          {student.name}
        </h1>

        <p className="text-sm text-neutral-500">
          Student academic profile
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 className="text-sm font-medium">
            Academic record
          </h2>

          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-neutral-500">
                Academic status
              </dt>

              <dd className="font-medium">
                {student.status}
              </dd>
            </div>

            <div>
              <dt className="text-neutral-500">
                Registered
              </dt>

              <dd>
                {new Date(
                  student.createdAt,
                ).toLocaleDateString("en-GB", {
                  timeZone: "UTC",
                })}
              </dd>
            </div>
          </dl>
        </section>



<section className="rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
  <h2 className="text-sm font-medium">
    Platform account
  </h2>

  {!student.userId ? (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-neutral-500">
        No platform account has been configured.
      </p>

      {student.status !== "ACTIVE" ? (
        <p className="text-xs text-neutral-500">
          Only active students can receive a platform account.
        </p>
      ) : !student.email ? (
        <p className="text-xs text-amber-600">
          Add and save a valid email address first.
        </p>
      ) : (
        <ProvisionAccountButton
          studentId={student.id}
        />
      )}
    </div>
  ) : !student.user ||
      student.user.role !== "STUDENT" ? (
    <p className="mt-4 text-sm text-red-600">
      Invalid account relationship. Contact an administrator.
    </p>
  ) : student.user.banned ? (
    <p className="mt-4 text-sm font-medium text-red-600">
      Account suspended
    </p>
  ) : student.user.accounts.length > 0 ? (
    <div className="mt-4 space-y-2">
      <p className="text-sm font-medium text-green-600 dark:text-green-400">
        Account activated
      </p>

      <p className="text-xs text-neutral-500">
        The student has configured their login credentials.
      </p>
    </div>
  ) : (
    <div className="mt-4 space-y-3">
      <p className="text-sm font-medium text-amber-600">
        Pending activation
      </p>

      {student.status === "ACTIVE" ? (
        <StudentInvitationButton
          studentId={student.id}
        />
      ) : (
        <p className="text-xs text-neutral-500">
          Restore active academic status before
          generating an invitation.
        </p>
      )}
    </div>
  )}
</section>


      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">
              Learning Assignments
            </h2>
            <p className="text-sm text-neutral-500">
              Assignments use exact published capsule versions and preserve historical progress.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/teacher/students/${encodeURIComponent(student.id)}/assignments`}
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700 dark:hover:bg-neutral-800"
            >
              View all assignments
            </Link>
            {student.status === "ACTIVE" ? (
              <Link
                href={`/teacher/students/${encodeURIComponent(student.id)}/assignments/new`}
                className="inline-flex min-h-10 items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
              >
                Assign Capsule
              </Link>
            ) : (
              <span className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-700">
                Restore active status to assign
              </span>
            )}
          </div>
        </div>

        {assignmentResult.success ? (
          <>
            <StudentAssignmentSummary
              assignments={assignmentResult.data}
            />
            <StudentAssignmentList
              studentId={student.id}
              assignments={assignmentResult.data}
            />
          </>
        ) : (
          <p
            role="alert"
            className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
          >
            Unable to load assignment history:{" "}
            {assignmentResult.message}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Personal information
        </h2>

        <StudentForm
          key={`${student.id}:${student.updatedAt.getTime()}`}
          student={student}
        />
      </section>
    </div>
  );
}

export default function StudentProfilePage({
  params,
}: PageProps) {
  return (
    <Suspense
      fallback={
        <p role="status" aria-busy="true">
          Loading student profile...
        </p>
      }
    >
      <StudentProfileContent params={params} />
    </Suspense>
  );
}
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getStudent } from "@/lib/students/student-management";

import {
  getStudentStatusHistory,
} from "@/lib/students/student-status-service";

import {
  getStudentTeacherNotes,
} from "@/lib/students/student-notes-service";

import {
  getStudentClasses,
} from "@/lib/students/student-classes-service";

import {
  STATUS_LABELS,
  STATUS_REASON_LABELS,
  type AcademicStatus,
} from "@/lib/students/student-status-domain";

import {
  listStudentAssignments,
} from "@/lib/assignments/assignment-query-service";

import { StudentForm } from "../student-form";
import { StudentStatusForm } from "../student-status-form";
import { ProvisionAccountButton } from "../provision-account-button";
import { StudentInvitationButton } from "../student-invitation-button";

import {
  StudentAssignmentSummary,
} from "../components/student-assignment-summary";

import {
  StudentAssignmentList,
} from "../components/student-assignment-list";

import {
  StudentStatusHistory,
} from "../components/student-status-history";

import {
  StudentPrivateNotes,
} from "../components/student-private-notes";

import {
  StudentClasses,
  StudentClassOverview,
} from "../components/student-classes";

import {
  StudentAcademicRecords,
} from "../components/student-academic-records";

import {
  resolveStudentProfileTab,
  StudentProfileTabs,
} from "../components/student-profile-tabs";

type PageProps = {
  params: Promise<{
    studentId: string;
  }>;

  searchParams: Promise<{
    tab?: string | string[];
  }>;
};

type Student = NonNullable<
  Awaited<ReturnType<typeof getStudent>>
>;

const statusClasses: Record<AcademicStatus, string> = {
  ACTIVE:
    "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300",

  INACTIVE:
    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",

  ARCHIVED:
    "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300",
};

const cardClass =
  "min-w-0 space-y-4 rounded-lg border " +
  "border-neutral-200 p-5 dark:border-neutral-800";

const secondaryLinkClass =
  "inline-flex min-h-10 items-center justify-center " +
  "rounded-md border border-neutral-300 px-4 py-2 " +
  "text-sm font-medium hover:bg-neutral-100 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 " +
  "dark:border-neutral-700 dark:hover:bg-neutral-800";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}

function initials(name: string) {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return parts.length > 1
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : parts[0]?.slice(0, 2).toUpperCase() ||
        "ST";
}

function profilePath(studentId: string) {
  return `/teacher/students/${encodeURIComponent(studentId)}`;
}

function LoadError({
  message,
}: {
  message: string;
}) {
  return (
    <p
      role="alert"
      className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
    >
      {message}
    </p>
  );
}

async function loadClasses(studentId: string) {
  try {
    return await getStudentClasses(studentId);
  } catch {
    return null;
  }
}

function AcademicRecord({
  student,
}: {
  student: Student;
}) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">
        Academic information
      </h2>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-neutral-500">
            Academic status
          </dt>

          <dd className="font-medium">
            {STATUS_LABELS[student.status]}
          </dd>
        </div>

        {student.statusReason && (
          <div>
            <dt className="text-neutral-500">
              Current reason
            </dt>

            <dd>
              {
                STATUS_REASON_LABELS[
                  student.statusReason
                ]
              }
            </dd>
          </div>
        )}

        {student.learningLanguage && (
          <div>
            <dt className="text-neutral-500">
              Learning language
            </dt>

            <dd className="break-words">
              {student.learningLanguage}
            </dd>
          </div>
        )}

        {student.proficiencyLevel && (
          <div>
            <dt className="text-neutral-500">
              Proficiency level
            </dt>

            <dd className="break-words">
              {student.proficiencyLevel}
            </dd>
          </div>
        )}

        <div>
          <dt className="text-neutral-500">
            Registered
          </dt>

          <dd>
            <time
              dateTime={
                student.createdAt.toISOString()
              }
            >
              {formatDate(student.createdAt)}
            </time>
          </dd>
        </div>

        {student.statusChangedAt && (
          <div>
            <dt className="text-neutral-500">
              Last status change
            </dt>

            <dd>
              <time
                dateTime={
                  student.statusChangedAt.toISOString()
                }
              >
                {formatDate(
                  student.statusChangedAt,
                )}
              </time>
            </dd>
          </div>
        )}

        {student.expectedReturnDate && (
          <div>
            <dt className="text-neutral-500">
              Expected return date
            </dt>

            <dd>
              <time
                dateTime={
                  student.expectedReturnDate
                    .toISOString()
                    .slice(0, 10)
                }
              >
                {formatDate(
                  student.expectedReturnDate,
                )}
              </time>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function ContactInformation({
  student,
}: {
  student: Student;
}) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">
        Contact information
      </h2>

      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-neutral-500">
            Email
          </dt>

          <dd className="break-all">
            {student.email || "Not provided"}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Phone
          </dt>

          <dd className="break-words">
            {student.phone || "Not provided"}
          </dd>
        </div>

        {student.timeZone && (
          <div>
            <dt className="text-neutral-500">
              Time zone
            </dt>

            <dd className="break-words">
              {student.timeZone}
            </dd>
          </div>
        )}
      </dl>

      <Link
        href={`${profilePath(student.id)}?tab=details#personal-information`}
        className={secondaryLinkClass}
      >
        Edit contact information
      </Link>
    </section>
  );
}

function LearningGoals({
  student,
}: {
  student: Student;
}) {
  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          Learning goals
        </h2>

        <Link
          href={`${profilePath(student.id)}?tab=details#academic-fields-heading`}
          className={secondaryLinkClass}
        >
          {student.learningGoals
            ? "Edit goals"
            : "Add goals"}
        </Link>
      </div>

      {student.learningGoals ? (
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {student.learningGoals}
        </p>
      ) : (
        <p className="text-sm text-neutral-500">
          No learning goals recorded yet.
          Add learning objectives to guide
          future academic planning.
        </p>
      )}
    </section>
  );
}

function PlatformAccount({
  student,
}: {
  student: Student;
}) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">
        Platform account
      </h2>

      {!student.userId ? (
        <div className="space-y-3">
          <p className="text-sm text-neutral-500">
            No platform account has been
            configured.
          </p>

          {student.status !== "ACTIVE" ? (
            <p className="text-xs text-neutral-500">
              Only active students can receive
              a platform account.
            </p>
          ) : !student.email ? (
            <p className="text-xs text-amber-600">
              Add and save a valid email
              address first.
            </p>
          ) : (
            <ProvisionAccountButton
              studentId={student.id}
            />
          )}
        </div>
      ) : !student.user ||
        student.user.role !== "STUDENT" ? (
        <LoadError
          message="Invalid account relationship. Contact an administrator."
        />
      ) : student.user.banned ? (
        <p className="text-sm font-medium text-red-600">
          Account suspended
        </p>
      ) : student.user.accounts.length > 0 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-green-600 dark:text-green-400">
            Account activated
          </p>

          <p className="text-xs text-neutral-500">
            The student has configured their
            login credentials.
          </p>

          {student.status !== "ACTIVE" && (
            <p className="text-xs text-amber-600 dark:text-amber-400">
              Student workspace access is
              restricted until active academic
              status is restored.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm font-medium text-amber-600">
            Pending activation
          </p>

          {student.status === "ACTIVE" ? (
            <StudentInvitationButton
              studentId={student.id}
            />
          ) : (
            <p className="text-xs text-neutral-500">
              Restore active academic status
              before generating an invitation.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

async function LearningPanel({
  student,
}: {
  student: Student;
}) {
  const result =
    await listStudentAssignments({
      studentId: student.id,
    });

  const path =
    `${profilePath(student.id)}/assignments`;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">
            Learning Assignments
          </h2>

          <p className="text-sm text-neutral-500">
            Assigned materials and recorded
            learning progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href={path}
            className={secondaryLinkClass}
          >
            View all assignments
          </Link>

          {student.status === "ACTIVE" ? (
            <Link
              href={`${path}/new`}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900"
            >
              Assign Capsule
            </Link>
          ) : (
            <span className="rounded-md border border-neutral-300 px-3 py-2 text-sm text-neutral-500 dark:border-neutral-700">
              Restore active status to assign
            </span>
          )}
        </div>
      </div>

      {result.success ? (
        <>
          <StudentAssignmentSummary
            assignments={result.data}
          />

          <StudentAssignmentList
            studentId={student.id}
            assignments={result.data}
          />
        </>
      ) : (
        <LoadError
          message={`Unable to load assignments: ${result.message}`}
        />
      )}
    </section>
  );
}

async function PrivateNotesPanel({
  studentId,
}: {
  studentId: string;
}) {
  try {
    const notes =
      await getStudentTeacherNotes(studentId);

    return (
      <StudentPrivateNotes
        key={studentId}
        studentId={studentId}
        notes={notes}
      />
    );
  } catch {
    return (
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">
          Private teacher notes
        </h2>

        <LoadError
          message="Unable to load private notes. Please refresh the profile."
        />
      </section>
    );
  }
}

async function OverviewPanel({
  student,
}: {
  student: Student;
}) {
  const [assignments, classes] =
    await Promise.all([
      listStudentAssignments({
        studentId: student.id,
      }),

      loadClasses(student.id),
    ]);

  return (
    <div className="space-y-6">
      <LearningGoals student={student} />

      {classes ? (
        <StudentClassOverview
          studentId={student.id}
          result={classes}
        />
      ) : (
        <section className={cardClass}>
          <h2 className="text-lg font-semibold">
            Class overview
          </h2>

          <LoadError
            message="Unable to load class information."
          />
        </section>
      )}

      <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">
            Learning overview
          </h2>

          <Link
            href={`${profilePath(student.id)}?tab=learning`}
            className={secondaryLinkClass}
          >
            View learning
          </Link>
        </div>

        {assignments.success ? (
          <StudentAssignmentSummary
            assignments={assignments.data}
          />
        ) : (
          <LoadError
            message={`Unable to load assignment summary: ${assignments.message}`}
          />
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <AcademicRecord student={student} />

        <ContactInformation
          student={student}
        />
      </div>

      <Suspense
        fallback={
          <p role="status" aria-busy="true">
            Loading private notes...
          </p>
        }
      >
        <PrivateNotesPanel
          studentId={student.id}
        />
      </Suspense>
    </div>
  );
}

async function ClassesPanel({
  studentId,
}: {
  studentId: string;
}) {
  const classes =
    await loadClasses(studentId);

  if (!classes) {
    return (
      <LoadError
        message="Unable to load class history."
      />
    );
  }

  return (
    <StudentClasses result={classes} />
  );
}

async function AcademicRecordsPanel({
  student,
}: {
  student: Student;
}) {
  const [assignments, classes, history] =
    await Promise.all([
      listStudentAssignments({
        studentId: student.id,
      }),

      loadClasses(student.id),

      getStudentStatusHistory(student.id),
    ]);

  return (
    <StudentAcademicRecords
      student={student}
      assignments={
        assignments.success
          ? assignments.data
          : null
      }
      classes={classes}
      history={history}
    />
  );
}

async function DetailsPanel({
  student,
}: {
  student: Student;
}) {
  const history =
    await getStudentStatusHistory(student.id);

  const profileVersion =
    `${student.id}:${student.updatedAt.getTime()}`;

  return (
    <div className="space-y-6">
      <section
        id="personal-information"
        className="space-y-4"
      >
        <h2 className="text-lg font-semibold">
          Personal and academic information
        </h2>

        <StudentForm
          key={`profile:${profileVersion}`}
          student={student}
        />
      </section>

      <AcademicRecord student={student} />

      <section id="manage-academic-status">
        <StudentStatusForm
          key={`status:${profileVersion}`}
          studentId={student.id}
          currentStatus={student.status}
          currentReason={student.statusReason}
          updatedAt={
            student.updatedAt.toISOString()
          }
        />
      </section>

      <PlatformAccount student={student} />

      <StudentStatusHistory
        entries={history}
      />
    </div>
  );
}

async function StudentProfileContent({
  params,
  searchParams,
}: PageProps) {
  const [{ studentId }, query] =
    await Promise.all([
      params,
      searchParams,
    ]);

  const student =
    await getStudent(studentId);

  if (!student) {
    notFound();
  }

  const activeTab =
    resolveStudentProfileTab(query.tab);

  const basePath =
    profilePath(student.id);

  const academicDescription = [
    student.learningLanguage,
    student.proficiencyLevel,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="min-w-0 space-y-6">
      <Link
        href="/teacher/students"
        className="text-sm text-neutral-500 hover:underline"
      >
        ← Back to students
      </Link>

      <header className="space-y-4 rounded-lg border border-neutral-200 p-5 dark:border-neutral-800">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-lg font-semibold dark:bg-neutral-800"
            >
              {initials(student.name)}
            </div>

            <div className="min-w-0 space-y-1">
              <h1 className="break-words text-2xl font-semibold">
                {student.name}
              </h1>

              {student.preferredName &&
                student.preferredName !==
                  student.name && (
                  <p className="break-words text-sm text-neutral-500">
                    Preferred name:{" "}
                    {student.preferredName}
                  </p>
                )}

              {academicDescription && (
                <p className="break-words text-sm text-neutral-600 dark:text-neutral-400">
                  {academicDescription}
                </p>
              )}

              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${statusClasses[student.status]}`}
              >
                {STATUS_LABELS[student.status]}
              </span>

              {student.statusReason && (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {
                    STATUS_REASON_LABELS[
                      student.statusReason
                    ]
                  }
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href={`${basePath}?tab=details#personal-information`}
              className={secondaryLinkClass}
            >
              Edit profile
            </Link>

            <Link
              href={`${basePath}?tab=details#manage-academic-status`}
              className={secondaryLinkClass}
            >
              {student.status === "ARCHIVED"
                ? "Reactivate student"
                : "Manage status"}
            </Link>
          </div>
        </div>

        <StudentProfileTabs
          studentId={student.id}
          activeTab={activeTab}
        />
      </header>

      {activeTab === "overview" && (
        <OverviewPanel student={student} />
      )}

      {activeTab === "learning" && (
        <LearningPanel student={student} />
      )}

      {activeTab === "classes" && (
        <ClassesPanel studentId={student.id} />
      )}

      {activeTab === "academic-records" && (
        <AcademicRecordsPanel student={student} />
      )}

      {activeTab === "details" && (
        <DetailsPanel student={student} />
      )}
    </div>
  );
}

export default function StudentProfilePage(
  props: PageProps,
) {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          aria-busy="true"
        >
          Loading student profile...
        </p>
      }
    >
      <StudentProfileContent {...props} />
    </Suspense>
  );
}