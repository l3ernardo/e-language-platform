
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { getMyAssignment } from "@/lib/assignments/get-my-assignment";
import { getMyAssignedCapsule } from "@/lib/assignments/get-my-assigned-capsule";
import { getMyAuthorizedResource } from "@/lib/assignments/get-my-authorized-resource";

import { StudentHtmlPlayer } from "../../../student-html-player";

import { CompleteResourceButton } from "../../../learning-actions";

type PageProps = {
  params: Promise<{
    assignmentId: string;
    resourceId: string;
  }>;
};

async function ResourcePlayerContent({
  params,
}: PageProps) {
  const { assignmentId, resourceId } = await params;

  const assignmentPath =
    `/student/materials/${encodeURIComponent(assignmentId)}`;

  /*
   * Task 011 — Package E
   *
   * Authorization must be evaluated before requesting
   * protected resource content.
   */

  const assignmentResult = await getMyAssignment({
    assignmentId,
  });

  const renderUnavailable = (message: string) => (
    <div className="space-y-4">
      <Link
        className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
        href={assignmentPath}
      >
        ← Back to assignment
      </Link>

      <p
        role="alert"
        className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200"
      >
        {message}
      </p>
    </div>
  );

  /*
   * Step 1 — Validate assignment access.
   */

  if (!assignmentResult.success) {
    if (assignmentResult.code === "NOT_FOUND") {
      notFound();
    }

    return renderUnavailable(
      assignmentResult.message,
    );
  }

  /*
   * Step 2 — Reject revoked assignments.
   */

  if (assignmentResult.data.status !== "ACTIVE") {
    notFound();
  }

  /*
   * Step 3 — Require explicit learning start.
   *
   * Opening a URL must never start an assignment
   * or bypass the learning-start requirement.
   */

  if (
    assignmentResult.data.progress.startedAt === null
  ) {
    return renderUnavailable(
      "Start the assignment before opening resources.",
    );
  }

  /*
   * Step 4 — Retrieve the exact pinned capsule.
   */

  const capsuleResult = await getMyAssignedCapsule({
    assignmentId,
  });

  if (!capsuleResult.success) {
    if (capsuleResult.code === "NOT_FOUND") {
      notFound();
    }

    return renderUnavailable(
      capsuleResult.message,
    );
  }

  /*
   * Step 5 — Authorize the requested resource.
   *
   * The service independently rechecks assignment
   * lifecycle, explicit start, current identity,
   * ownership and pinned-version membership.
   */

  const resourceResult =
    await getMyAuthorizedResource({
      assignmentId,
      resourceId,
    });

  if (!resourceResult.success) {
    if (resourceResult.code === "NOT_FOUND") {
      notFound();
    }

    return renderUnavailable(
      resourceResult.message,
    );
  }

  const capsule = capsuleResult.data;
  const resource = resourceResult.data;
  const progress = assignmentResult.data.progress;

  const currentIndex = capsule.resources.findIndex(
    (item) => item.id === resourceId,
  );

  /*
   * Do not render resources outside the authorized
   * capsule resource list.
   */

  if (currentIndex === -1) {
    notFound();
  }

  const previous =
    currentIndex > 0
      ? capsule.resources[currentIndex - 1]
      : null;

  const next =
    currentIndex < capsule.resources.length - 1
      ? capsule.resources[currentIndex + 1]
      : null;

  const completed =
    progress.completedResourceIds.includes(
      resourceId,
    );

  return (
    <div className={resource.type === "INTERACTIVE_HTML" ? "mx-auto w-full max-w-7xl space-y-4" : "mx-auto max-w-4xl space-y-6"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
          href={assignmentPath}
        >
          ← Back to assignment
        </Link>

        <Link
          className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
          href="/student/materials"
        >
          My Learning
        </Link>
      </div>

      <header className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-muted dark:text-neutral-400">
          Resource {currentIndex + 1} of{" "}
          {capsule.resources.length}
        </p>

        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          {resource.title}
        </h2>

        {resource.description ? (
          <p className="text-sm leading-6 text-brand-muted dark:text-neutral-300">
            {resource.description}
          </p>
        ) : null}
      </header>

      <section
        aria-label="Learning progress"
        className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="flex items-center justify-between gap-3 text-sm text-brand-text dark:text-neutral-100">
          <span className="font-medium text-brand-deep-navy dark:text-neutral-100">
            Overall progress
          </span>

          <span>
            {progress.completedResourceCount} of{" "}
            {progress.requiredResourceCount} resources
            {" · "}
            {progress.completionPercentage}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Assignment completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={
            progress.completionPercentage
          }
          className="mt-3 h-2 overflow-hidden rounded-full bg-brand-border dark:bg-neutral-800"
        >
          <div
            className="h-full bg-brand-violet"
            style={{
              width:
                `${progress.completionPercentage}%`,
            }}
          />
        </div>
      </section>

      {completed ? (
        <p
          role="status"
          className="text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          Completed
        </p>
      ) : null}

      <section className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        {resource.type === "INTERACTIVE_HTML" ? (
          <StudentHtmlPlayer key={`${assignmentId}:${resourceId}`} assignmentId={assignmentId} resourceId={resourceId} title={resource.title} />
        ) : resource.type === "TEXT" ? (
          <div className="whitespace-pre-wrap break-words text-base leading-7 text-brand-text dark:text-neutral-200">
            {resource.text}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm leading-6 text-brand-muted dark:text-neutral-300">
              This resource opens outside the Student
              Workspace. Completion is recorded only
              when you choose to mark it as completed.
            </p>

            {resource.url ? (
              <a
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                href={resource.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                Open{" "}
                {resource.type === "EXTERNAL_VIDEO"
                  ? "external video"
                  : resource.type ===
                      "EXTERNAL_ACTIVITY"
                    ? "external activity"
                    : "presentation"}

                <span className="sr-only">
                  {" "}(opens in a new tab)
                </span>
              </a>
            ) : (
              <p
                role="alert"
                className="text-sm text-amber-700 dark:text-amber-300"
              >
                This external resource is currently
                unavailable.
              </p>
            )}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {previous ? (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={`${assignmentPath}/resources/${encodeURIComponent(previous.id)}`}
          >
            ← Previous
          </Link>
        ) : (
          <span />
        )}

        {resource.type !== "INTERACTIVE_HTML" && (
          <CompleteResourceButton assignmentId={assignmentId} completed={completed} resourceId={resourceId} />
        )}

        {next ? (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={`${assignmentPath}/resources/${encodeURIComponent(next.id)}`}
          >
            Next →
          </Link>
        ) : (
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
            href={assignmentPath}
          >
            Return to assignment
          </Link>
        )}
      </div>
    </div>
  );
}

export default function ResourcePlayerPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <p
          aria-busy="true"
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading your learning experience...
        </p>
      }
    >
      <ResourcePlayerContent {...props} />
    </Suspense>
  );
}
