import { Suspense } from "react";
import Link from "next/link";

import { getPlatformHealth } from "@/lib/admin/platform-health";
import type { PlatformHealthState } from "@/lib/admin/platform-health";
import { requirePermission } from "@/lib/auth-authorization";

const STATE_LABELS: Record<PlatformHealthState, string> = {
  healthy: "Healthy",
  degraded: "Degraded",
  unavailable: "Unavailable",
  unknown: "Unknown",
  configured: "Configured",
  not_configured: "Not configured",
};

const STATE_STYLES: Record<PlatformHealthState, string> = {
  healthy:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  degraded:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  unavailable:
    "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
  unknown:
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
  configured:
    "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  not_configured:
    "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
};

async function AdminOverview() {
  const user = await requirePermission(
    "administrative-functions",
  );
  const health = await getPlatformHealth();
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight text-brand-deep-navy sm:text-3xl dark:text-neutral-100">
          {firstName ? `Welcome, ${firstName}!` : "Welcome!"}
        </h2>

        <p className="max-w-3xl leading-7 text-brand-muted dark:text-neutral-300">
          System Admin is the platform-level workspace for managing account
          identities, approved access operations, and core platform health.
        </p>
      </section>

      <section aria-labelledby="platform-health-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2
              id="platform-health-heading"
              className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
            >
              Platform health
            </h2>
            <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
              Current application checks and configuration status. This is not
              an uptime or infrastructure monitoring report.
            </p>
          </div>
          <p className="text-xs text-brand-muted dark:text-neutral-400">
            Checked {new Date(health.checkedAt).toLocaleString()}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {health.indicators.map((indicator) => (
            <article
              key={indicator.id}
              className="rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
                  {indicator.title}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATE_STYLES[indicator.state]}`}
                >
                  {STATE_LABELS[indicator.state]}
                </span>
              </div>
              <p className="mt-3 text-sm leading-6 text-brand-muted dark:text-neutral-400">
                {indicator.summary}
              </p>
              {indicator.latencyMs !== undefined && (
                <p className="mt-3 text-xs text-brand-muted dark:text-neutral-400">
                  Database check: {indicator.latencyMs} ms
                </p>
              )}
            </article>
          ))}
        </div>

        <p className="text-xs text-brand-muted dark:text-neutral-400">
          Checks run when this page is requested. Storage and AI show
          configuration only; external connectivity is not tested.
        </p>
      </section>

      <section className="space-y-4 border-t border-brand-border pt-8 dark:border-neutral-800">
        <h2 className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100">
          Administration
        </h2>

        <Link
          href="/admin/users"
          className="block rounded-xl border border-brand-border bg-white p-5 hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-800 dark:bg-neutral-900 dark:hover:bg-neutral-800"
        >
          <h3 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
            Users & Access
          </h3>
          <p className="mt-2 text-sm text-brand-muted dark:text-neutral-400">
            View platform account identities and manage approved account access
            operations. Student learning records and teacher-private information
            are not available in this workspace.
          </p>
          <span className="mt-4 inline-block text-sm font-medium text-brand-deep-navy underline underline-offset-4">
            Open Users & Access
          </span>
        </Link>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading overview...
        </p>
      }
    >
      <AdminOverview />
    </Suspense>
  );
}
