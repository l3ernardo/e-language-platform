import Link from "next/link";
import { notFound } from "next/navigation";

import {
  getMyAssignment,
  getMyAssignedCapsule,
  getMyAuthorizedResource,
} from "@/lib/assignments/student-assignment-query-service";

import { CompleteResourceButton } from "../../../learning-actions";

type PageProps = {
  params: Promise<{
    assignmentId: string;
    resourceId: string;
  }>;
};

export default async function ResourcePlayerPage({
  params,
}: PageProps) {
  const { assignmentId, resourceId } = await params;
  const [assignmentResult, capsuleResult, resourceResult] =
    await Promise.all([
      getMyAssignment({ assignmentId }),
      getMyAssignedCapsule({ assignmentId }),
      getMyAuthorizedResource({ assignmentId, resourceId }),
    ]);

  if (!assignmentResult.success && assignmentResult.code === "NOT_FOUND") {
    notFound();
  }

  if (
    !assignmentResult.success ||
    !capsuleResult.success ||
    !resourceResult.success
  ) {
    const message =
      assignmentResult.success
        ? capsuleResult.success
          ? resourceResult.success
            ? ""
            : resourceResult.message
          : capsuleResult.message
        : assignmentResult.message;

    return (
      <div className="space-y-4">
        <Link
          className="text-sm text-neutral-500 hover:underline"
          href={`/student/materials/${encodeURIComponent(assignmentId)}`}
        >
          ← Back to assignment
        </Link>
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {message}
        </p>
      </div>
    );
  }

  if (assignmentResult.data.status === "REVOKED") {
    notFound();
  }

  if (assignmentResult.data.progress.startedAt === null) {
    return (
      <div className="space-y-4">
        <Link
          className="text-sm text-neutral-500 hover:underline"
          href={`/student/materials/${encodeURIComponent(assignmentId)}`}
        >
          ← Back to assignment
        </Link>
        <p
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
        >
          Start the assignment before opening resources.
        </p>
      </div>
    );
  }

  const capsule = capsuleResult.data;
  const resource = resourceResult.data;
  const progress = assignmentResult.data.progress;
  const currentIndex = capsule.resources.findIndex((item) => item.id === resourceId);
  const previous = currentIndex > 0 ? capsule.resources[currentIndex - 1] : null;
  const next =
    currentIndex >= 0 && currentIndex < capsule.resources.length - 1
      ? capsule.resources[currentIndex + 1]
      : null;
  const completed = progress.completedResourceIds.includes(resourceId);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="text-sm text-neutral-500 hover:underline"
          href={`/student/materials/${encodeURIComponent(assignmentId)}`}
        >
          ← Back to assignment
        </Link>
        <Link className="text-sm text-neutral-500 hover:underline" href="/student/materials">
          My Materials
        </Link>
      </div>

      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">
          Resource {currentIndex + 1} of {capsule.resources.length}
        </p>
        <h2 className="text-2xl font-semibold tracking-tight">{resource.title}</h2>
        {resource.description ? (
          <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
            {resource.description}
          </p>
        ) : null}
      </header>

      <section aria-label="Learning progress" className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium">Overall progress</span>
          <span>
            {progress.completedResourceCount} of {progress.requiredResourceCount} resources ·{" "}
            {progress.completionPercentage}%
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
          <div
            aria-label={`${progress.completionPercentage}% complete`}
            className="h-full bg-neutral-950 dark:bg-neutral-100"
            style={{ width: `${progress.completionPercentage}%` }}
          />
        </div>
      </section>

      {completed ? (
        <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">
          Completed
        </p>
      ) : null}

      <section className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950">
        {resource.type === "TEXT" ? (
          <div className="whitespace-pre-wrap text-base leading-7 text-neutral-800 dark:text-neutral-200">
            {resource.text}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
              This resource opens outside the Student Workspace. Completion is recorded only when you choose to mark it as completed.
            </p>
            {resource.url ? (
              <a
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-neutral-950 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white"
                href={resource.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open{" "}
                {resource.type === "EXTERNAL_VIDEO"
                  ? "external video"
                  : resource.type === "EXTERNAL_ACTIVITY"
                    ? "external activity"
                    : "presentation"}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : null}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {previous ? (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={`/student/materials/${encodeURIComponent(assignmentId)}/resources/${encodeURIComponent(previous.id)}`}
          >
            ← Previous
          </Link>
        ) : (
          <span />
        )}

        <CompleteResourceButton
          assignmentId={assignmentId}
          completed={completed}
          resourceId={resourceId}
        />

        {next ? (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={`/student/materials/${encodeURIComponent(assignmentId)}/resources/${encodeURIComponent(next.id)}`}
          >
            Next →
          </Link>
        ) : (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={`/student/materials/${encodeURIComponent(assignmentId)}`}
          >
            Return to assignment
          </Link>
        )}
      </div>
    </div>
  );
}
