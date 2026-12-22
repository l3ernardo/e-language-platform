
import Link from "next/link";
import { Suspense } from "react";
import { formatAssignmentDate } from "@/lib/assignments/format-assignment-date";
import { notFound } from "next/navigation";

import { getMyAssignment } from "@/lib/assignments/get-my-assignment";
import { getMyAssignedCapsule } from "@/lib/assignments/get-my-assigned-capsule";

import { StartLearningButton } from "../learning-actions";

type PageProps = {
  params: Promise<{ assignmentId: string }>;
};

async function AssignmentDetailContent({
  params,
}: PageProps) {
  const { assignmentId } = await params;
  const assignmentResult = await getMyAssignment({ assignmentId });

  if (!assignmentResult.success) {
    if (assignmentResult.code === "NOT_FOUND") {
      notFound();
    }

    return (
      <div className="space-y-4">
        <BackLink assignmentId={null} />
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {assignmentResult.message}
        </p>
      </div>
    );
  }

  if (assignmentResult.data.status === "REVOKED") {
    return (
      <div className="max-w-3xl space-y-6">
        <BackLink assignmentId={null} />
        <header className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-muted dark:text-neutral-400">
            Revoked assignment
          </p>
          <h2 className="text-2xl font-semibold text-brand-deep-navy dark:text-neutral-100">
            This assignment is no longer active
          </h2>
        </header>
        <p className="text-sm text-brand-muted dark:text-neutral-300">
          The assigned Building Block content is unavailable. Its progress record remains in your history.
        </p>
      </div>
    );
  }

  const capsuleResult = await getMyAssignedCapsule({ assignmentId });
  if (!capsuleResult.success) {
    return (
      <div className="space-y-4">
        <BackLink assignmentId={null} />
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {capsuleResult.message}
        </p>
      </div>
    );
  }

  const assignment = assignmentResult.data;
  const capsule = capsuleResult.data;
  const progress = assignment.progress;
  const firstResource = capsule.resources[0];

  return (
    <div className="max-w-4xl space-y-6">
      <BackLink assignmentId={null} />

      <header className="space-y-3">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-muted dark:text-neutral-400">
          Assigned Building Block
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          {capsule.title}
        </h2>
        {capsule.description ? (
          <p className="max-w-3xl leading-7 text-brand-muted dark:text-neutral-300">
            {capsule.description}
          </p>
        ) : null}
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <DetailCard label="Progress" value={`${progress.completionPercentage}%`} />
        <DetailCard
          label="Resources"
          value={`${progress.completedResourceCount} of ${progress.requiredResourceCount}`}
        />
        <DetailCard label="Assigned" value={formatAssignmentDate(assignment.assignedAt)} />
      </section>

      <section className="space-y-3 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
        <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
          Teacher instructions
        </h3>
        <p className="text-sm leading-6 text-brand-text dark:text-neutral-300">
          {assignment.instructions ?? "No additional instructions were provided."}
        </p>
        {assignment.dueDate ? (
          <p className="text-sm text-brand-muted dark:text-neutral-400">
            Informational due date: {formatAssignmentDate(assignment.dueDate)}
          </p>
        ) : null}
      </section>

      {progress.state === "COMPLETED" ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
        >
          This assignment is complete. You can review every authorized resource.
        </p>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            Resources
          </h3>
          {firstResource ? (
            progress.startedAt ? (
              <Link
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-brand-deep-navy px-4 py-2 text-sm font-semibold text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
                href={`/student/materials/${encodeURIComponent(assignmentId)}/resources/${encodeURIComponent(firstResource.id)}`}
              >
                {progress.state === "COMPLETED" ? "Review resources" : "Continue learning"}
              </Link>
            ) : (
              <StartLearningButton assignmentId={assignmentId} started={false} />
            )
          ) : null}
        </div>

        {capsule.resources.length === 0 ? (
          <p className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-4 text-sm text-brand-muted dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
            No deliverable resources are available for this assigned version.
          </p>
        ) : (
          <ol className="grid gap-3">
            {capsule.resources.map((resource, index) => {
              const completed = progress.completedResourceIds.includes(resource.id);
              return (
                <li
                  className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900"
                  key={resource.id}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs text-brand-muted dark:text-neutral-400">
                        Resource {index + 1}
                      </p>
                      <h4 className="font-medium text-brand-deep-navy dark:text-neutral-100">
                        {resource.title}
                      </h4>
                      {resource.description ? (
                        <p className="text-sm text-brand-muted dark:text-neutral-300">
                          {resource.description}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={
                        completed
                          ? "rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                          : "rounded-full bg-brand-surface px-2 py-1 text-xs font-medium text-brand-muted dark:bg-neutral-800 dark:text-neutral-300"
                      }
                    >
                      {completed ? "Completed" : "Not completed"}
                    </span>
                  </div>
                  {progress.startedAt ? (
                    <Link
                      className="mt-3 inline-flex min-h-10 items-center text-sm font-medium text-brand-deep-navy underline underline-offset-4 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
                      href={`/student/materials/${encodeURIComponent(assignmentId)}/resources/${encodeURIComponent(resource.id)}`}
                    >
                      Open resource
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}

function BackLink({ assignmentId }: { assignmentId: string | null }) {
  void assignmentId;
  return (
    <Link
      className="text-sm font-medium text-brand-deep-navy hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
      href="/student/materials"
    >
      ← Back to My Learning
    </Link>
  );
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <p className="text-xs font-medium uppercase tracking-wide text-brand-muted dark:text-neutral-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
        {value}
      </p>
    </div>
  );
}

export default function AssignmentDetailPage(props: PageProps) {
  return (
    <Suspense
      fallback={
        <p
          aria-busy="true"
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading your assignment...
        </p>
      }
    >
      <AssignmentDetailContent {...props} />
    </Suspense>
  );
}
