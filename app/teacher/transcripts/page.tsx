
import Link from "next/link";
import { Suspense } from "react";
import { buttonStyles, IconCircle } from "@/app/components/ui/primitives";
import { StatusBadge, emptyStateClass } from "@/app/components/ui/controls";
import { notFound } from "next/navigation";

import { TranscriptUploadForm } from "./transcript-upload-form";
import { TranscriptDeleteButton } from "./transcript-delete-button";

import { getCurrentUser } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";

import { getEligibleTranscriptLessons } from "@/lib/booking/lesson-transcript-queries";
import { TranscriptAssociationControl } from "./transcript-association-control";

function isTranscriptFilename(filename: string): boolean {
  return /\.(txt|md)$/i.test(filename);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

async function TeacherTranscriptsContent() {
  const user = await getCurrentUser();
  if (!user || user.role !== "TEACHER") notFound();

  const [storedDocuments, eligibleLessons] = await Promise.all([
    prisma.managedAsset.findMany({
      where: {
        ownerType: "TEACHER",
        ownerId: user.id,
        resourceType: "DOCUMENT",
        status: "READY",
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        originalFilename: true,
        sizeBytes: true,
        createdAt: true,
        revision: true,
        lessonTranscript: {
          select: {
            id: true,
            createdAt: true,
            lessonBooking: {
              select: {
                student: {
                  select: {
                    name: true,
                  },
                },
                lesson: {
                  select: {
                    title: true,
                    startsAt: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    getEligibleTranscriptLessons(),
  ]);

  const transcripts = storedDocuments.filter((item) =>
    isTranscriptFilename(item.originalFilename),
  );

  return (
    <div className="min-w-0 space-y-8">
      <header className="space-y-3 rounded-xl bg-brand-charcoal p-6 text-white sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-accent">
          Lesson documentation
        </p>
        <h1 className="text-2xl font-semibold">Transcripts</h1>
        <p className="max-w-2xl text-sm leading-6 text-neutral-300">
          Upload and access exported lesson transcripts. Analysis is not part
          of this first increment.
        </p>
      </header>

      <section aria-label="Transcript summary" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Uploaded transcripts", value: transcripts.length },
          { label: "Associated", value: transcripts.filter((item) => item.lessonTranscript).length },
          { label: "Not associated", value: transcripts.filter((item) => !item.lessonTranscript).length },
        ].map((metric) => (
          <div key={metric.label} className="space-y-2 rounded-xl border border-workspace-border border-b-4 border-b-brand-accent bg-workspace-surface p-4 dark:border-neutral-800 dark:border-b-brand-accent dark:bg-neutral-900">
            <p className="text-sm font-medium text-neutral-600 dark:text-neutral-400">{metric.label}</p>
            <p className="text-3xl font-semibold tabular-nums">{metric.value}</p>
          </div>
        ))}
      </section>

      <TranscriptUploadForm />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Uploaded transcripts</h2>
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Transcript files stored in your teacher workspace.
          </p>
        </div>

        {transcripts.length === 0 ? (
          <div className={emptyStateClass}>
            <div className="flex justify-center"><IconCircle tone="soft"><svg aria-hidden="true" className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/></svg></IconCircle></div>
            <p className="font-medium">No transcripts uploaded yet</p>
            <p className="mt-1 text-sm text-neutral-500">
              Uploaded TXT and Markdown files will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-workspace-border rounded-xl border border-workspace-border bg-workspace-surface dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {transcripts.map((transcript) => {
              const association = transcript.lessonTranscript;

              return (
                <li
                  key={transcript.id}
                  className="flex flex-wrap items-start justify-between gap-4 p-5"
                >
                  <div className="min-w-0 flex-1 basis-72 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="min-w-0 break-all text-sm font-semibold">{transcript.originalFilename}</p>
                      <StatusBadge tone={association ? "success" : "warning"}>{association ? "Associated" : "Not associated"}</StatusBadge>
                    </div>

                    <p className="text-xs text-neutral-500">
                      {formatBytes(transcript.sizeBytes)} ·{" "}
                      {transcript.createdAt.toLocaleString()}
                    </p>

                    {association ? (
                      <p className="text-sm text-neutral-600 dark:text-neutral-400">
                        Associated with:{" "}
                        <span className="font-medium">
                          {association.lessonBooking.lesson.title}
                        </span>
                        {" · "}
                        {association.lessonBooking.student.name}
                        {" · "}
                        {association.lessonBooking.lesson.startsAt.toLocaleDateString()}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm text-amber-700 dark:text-amber-400">
                          Not associated with a lesson
                        </p>

                        <TranscriptAssociationControl
                          assetId={transcript.id}
                          eligibleLessons={eligibleLessons}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-start gap-2">
                    <Link
                      href={`/api/teacher/content/assets/${transcript.id}`}
                      className={buttonStyles.outline}
                    >
                      Download
                    </Link>

                    <TranscriptDeleteButton
                      assetId={transcript.id}
                      revision={transcript.revision}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function TeacherTranscriptsPage() {
  return (
    <Suspense
      fallback={
        <div role="status" aria-busy="true" className="p-6 text-sm text-neutral-500">
          Loading transcripts...
        </div>
      }
    >
      <TeacherTranscriptsContent />
    </Suspense>
  );
}
