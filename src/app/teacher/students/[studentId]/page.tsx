import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { getSchedulingSettings } from "@/lib/scheduling/availability-service";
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
} from "@/lib/assignments/list-student-assignments";

import { StudentLearningEditor } from "../components/student-learning-editor";
import { StudentProfileOverview } from "../components/student-profile-overview";
import { AssignedLearningFilter } from "../components/assigned-learning-filter";
import { StudentForm } from "../student-form";
import { StudentStatusForm } from "../student-status-form";
import { ProvisionAccountButton } from "../provision-account-button";
import { StudentInvitationButton } from "../student-invitation-button";

import {
  StudentAssignmentSummary,
} from "../components/student-assignment-summary";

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
    edit?: string | string[];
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
          href={`${profilePath(student.id)}?tab=learning&edit=goals#learningGoals`}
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

function PortalAccess({ student }: { student: Student }) {
  const user = student.user;
  const linked = Boolean(student.userId && user && user.role === "STUDENT");
  const configured = linked && Boolean(user?.accounts.length);
  const invitation = user?.invitation;
  const pending = !configured && Boolean(invitation && !invitation.consumedAt && invitation.expiresAt > new Date());
  const suspended = Boolean(user?.banned && (!user.banExpires || user.banExpires >= new Date()));
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">Portal access</h2>
      <p className="text-sm font-medium">{configured ? "Account linked" : pending ? "Invitation pending" : "Not invited"}</p>
      <p className="text-sm text-neutral-500">{student.status !== "ACTIVE" ? "Portal access blocked until academic status returns to Active." : suspended ? "Portal access blocked: account suspended." : configured ? "Eligible for student portal access, subject to security checks." : "Portal access requires configured login credentials."}</p>
      {student.userId && !linked ? <LoadError message="Invalid account relationship. Contact an administrator." /> : suspended ? <p className="text-sm text-red-600">Account suspended</p> : configured ? null : !linked ? (
        student.status !== "ACTIVE" ? <p className="text-xs text-neutral-500">Restore Active status before configuring portal access.</p> : !student.email ? <p className="text-xs text-amber-600">Add and save a valid email address first.</p> : <ProvisionAccountButton studentId={student.id} />
      ) : student.status === "ACTIVE" ? <StudentInvitationButton studentId={student.id} /> : <p className="text-xs text-neutral-500">Restore Active status before generating an invitation link.</p>}
      {pending && invitation && <p className="text-xs text-neutral-500">Invitation expires: {formatDate(invitation.expiresAt)}. Generating a link does not send an email.</p>}
      <p className="text-xs text-neutral-500">Academic status and portal account configuration are managed separately.</p>
    </section>
  );
}

async function LearningPanel({
  student,
  editGoals,
}: {
  student: Student;
  editGoals: boolean;
}) {
  const result =
    await listStudentAssignments({
      studentId: student.id,
    });

  const path =
    `${profilePath(student.id)}/assignments`;

  return (
    <div className="space-y-6">
      <StudentLearningEditor key={`${student.id}:goals:${editGoals}`} studentId={student.id} field="learningGoals" value={student.learningGoals} initiallyEditing={editGoals} />
      <section className={cardClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">
            Assigned learning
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
              Assign content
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

          <AssignedLearningFilter
            studentId={student.id}
            assignments={result.data}
          />
        </>
      ) : (
        <LoadError
          message={`Unable to load assignments: ${result.message}`}
        />
      )}
      <p className="text-xs text-neutral-500">Assessment task assignment is not available yet. Existing assessment results remain in Academic Records.</p>
    </section>
    </div>
  );
}

async function PrivateNotesPanel({
  studentId,
}: {
  studentId: string;
}) {
  const notes = await getStudentTeacherNotes(studentId)
    .catch(() => null);

  if (notes === null) {
    return (
      <section className={cardClass}>
        <h2 className="text-lg font-semibold">
          Teacher’s Private Notes
        </h2>

        <LoadError
          message="Unable to load private notes. Please refresh the profile."
        />
      </section>
    );
  }

  return (
    <StudentPrivateNotes
      key={studentId}
      studentId={studentId}
      notes={notes}
    />
  );
}

async function OverviewPanel({
  student,
}: {
  student: Student;
}) {
  const [assignments, classes, notes] = await Promise.all([
    listStudentAssignments({ studentId: student.id }),
    loadClasses(student.id),
    getStudentTeacherNotes(student.id).catch(() => null),
  ]);

  return (
    <StudentProfileOverview
      student={student}
      assignments={assignments.success ? assignments.data : null}
      classes={classes}
      notes={notes}
    />
  );
}

function FutureProfilePanel({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <section className={cardClass}>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">{description}</p>
      <p className="text-sm text-neutral-500">This section will become available in a future platform update.</p>
    </section>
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
  const [history, settings] = await Promise.all([
    getStudentStatusHistory(student.id),
    getSchedulingSettings(),
  ]);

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
          key={student.id}
          student={student}
          defaultTimeZone={settings?.timeZone ?? ""}
        />
      </section>

      <p className="text-sm text-neutral-500">
        Registered on: <time dateTime={student.createdAt.toISOString()}>{formatDate(student.createdAt)}</time>
      </p>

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

      <PortalAccess student={student} />

      {student.statusChangedAt && (
        <p className="text-sm text-neutral-500">Last status change: {formatDate(student.statusChangedAt)}</p>
      )}
      {student.expectedReturnDate && (
        <p className="text-sm text-neutral-500">Expected return date: {formatDate(student.expectedReturnDate)}</p>
      )}
      <StudentStatusHistory entries={history} />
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

              {student.status !== "ACTIVE" && student.statusReason && (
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

      {activeTab === "progress" && (
        <LearningPanel student={student} editGoals={query.edit === "goals"} />
      )}

      {activeTab === "attendance" && (
        <FutureProfilePanel title="Attendance" description="Attendance history and attendance metrics will be available when attendance tracking is introduced." />
      )}

      {activeTab === "assessments" && (
        <FutureProfilePanel title="Assessments" description="Formal assessments, teacher feedback and learning snapshots will be introduced in a future phase." />
      )}

      {activeTab === "learning-gps" && (
        <FutureProfilePanel title="Learning GPS" description="A structured view of learning direction and progress will be introduced in a future phase." />
      )}

      {activeTab === "classes" && (
        <ClassesPanel studentId={student.id} />
      )}

      {activeTab === "notes" && (
        <Suspense
          fallback={
            <p role="status" aria-busy="true">
              Loading private notes...
            </p>
          }
        >
          <PrivateNotesPanel studentId={student.id} />
        </Suspense>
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