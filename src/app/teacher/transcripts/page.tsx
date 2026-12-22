
import { Suspense } from "react";
import Link from "next/link";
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

function formatDateTime(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(value);
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
}

export default function TeacherTranscriptsPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-6 py-8">
          <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
            Loading transcripts...
          </p>
        </main>
      }
    >
      <TeacherTranscriptsContent />
    </Suspense>
  );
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
    <main className="mx-auto max-w-5xl space-y-8 px-6 py-8">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-violet">
          Teacher Workspace
        </p>
        <h1 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">
          Transcripts
        </h1>
        <p className="max-w-2xl text-sm text-brand-muted dark:text-neutral-400">
          Upload and access exported lesson transcripts. Analysis is not part
          of this first increment.
        </p>
      </header>

      <TranscriptUploadForm />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
            Uploaded transcripts
          </h2>
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Transcript files stored in your teacher workspace.
          </p>
        </div>

        {transcripts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface/50 p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <p className="font-medium text-brand-deep-navy dark:text-neutral-100">
              No transcripts uploaded yet
            </p>
            <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
              Uploaded TXT and Markdown files will appear here.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-brand-border rounded-xl border border-brand-border bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {transcripts.map((transcript) => {
              const association = transcript.lessonTranscript;

              return (
                <li
                  key={transcript.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="break-all text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                      {transcript.originalFilename}
                    </p>

                    <p className="text-xs text-brand-muted dark:text-neutral-400">
                      {formatBytes(transcript.sizeBytes)} ·{" "}
                      {formatDateTime(transcript.createdAt)}
                    </p>

                    {association ? (
                      <p className="text-sm text-brand-muted dark:text-neutral-400">
                        Associated with:{" "}
                        <span className="font-medium text-brand-deep-navy dark:text-neutral-100">
                          {association.lessonBooking.lesson.title}
                        </span>
                        {" · "}
                        {association.lessonBooking.student.name}
                        {" · "}
                        {formatDate(association.lessonBooking.lesson.startsAt)}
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

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/api/teacher/content/assets/${transcript.id}`}
                      className="rounded-md border border-brand-border px-3 py-2 text-sm font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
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
    </main>
  );
}
