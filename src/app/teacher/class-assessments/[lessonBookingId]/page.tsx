import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getTeacherClassAssessmentContext,
} from "@/lib/booking/teacher-class-assessment-service";

import { TeacherClassAssessmentForm } from "./teacher-class-assessment-form";

type PageProps = {
  params: Promise<{
    lessonBookingId: string;
  }>;
};

export default function TeacherClassAssessmentPage({
  params,
}: PageProps) {
  return (
    <Suspense fallback={<AssessmentLoadingFallback />}>
      <TeacherClassAssessmentContent params={params} />
    </Suspense>
  );
}

async function TeacherClassAssessmentContent({
  params,
}: PageProps) {
  const { lessonBookingId } = await params;

  const context =
    await getTeacherClassAssessmentContext(lessonBookingId);

  if (!context) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/teacher/calendar/lessons/${context.lesson.id}`}
        className="text-sm text-neutral-500 hover:underline"
      >
        &larr; Back to lesson
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          Class assessment
        </h1>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Record your observations and evaluate the student&apos;s
          progress during this lesson.
        </p>
      </header>

      <section className="rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-semibold">
          Lesson information
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-neutral-500">Student</dt>
            <dd className="text-sm font-medium">
              {context.student.name}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-neutral-500">Lesson</dt>
            <dd className="text-sm font-medium">
              {context.lesson.title}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-neutral-500">Date</dt>
            <dd className="text-sm font-medium">
              {new Intl.DateTimeFormat("en-GB", {
                dateStyle: "full",
                timeZone: "UTC",
              }).format(new Date(context.lesson.startsAt))}
            </dd>
          </div>
        </dl>
      </section>

      <TeacherClassAssessmentForm
        lessonBookingId={context.id}
        transcripts={context.transcripts.map((transcript) => ({
          id: transcript.id,
          filename: transcript.asset.originalFilename,
          status: transcript.asset.status,
          createdAt: transcript.createdAt.toISOString(),
        }))}
        assessment={context.assessment ? {
          ...context.assessment,
          publishedAt: context.assessment.publishedAt?.toISOString() ?? null,
        } : null}
      />
    </div>
  );
}

function AssessmentLoadingFallback() {
  return (
    <main
      aria-busy="true"
      className="mx-auto max-w-4xl space-y-6"
    >
      <p role="status" className="text-sm text-neutral-500">
        Loading class assessment...
      </p>
    </main>
  );
}
