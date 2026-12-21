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
        className="text-sm font-medium text-brand-deep-navy underline-offset-4 hover:text-brand-violet hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-300"
      >
        &larr; Back to lesson
      </Link>

      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          Class feedback
        </h1>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Prepare feedback for the student based on your observations
          from this lesson.
        </p>
      </header>

      <section className="rounded-xl border border-brand-border bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Lesson information
        </h2>

        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Student</dt>
            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {context.student.name}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Lesson</dt>
            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
              {context.lesson.title}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-brand-muted dark:text-neutral-400">Date</dt>
            <dd className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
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
      <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
        Loading class assessment...
      </p>
    </main>
  );
}
