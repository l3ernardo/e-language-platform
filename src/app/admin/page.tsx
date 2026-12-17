
import { Suspense } from "react";
import Link from "next/link";

import { requirePermission } from "@/lib/auth-authorization";

async function AdminOverview() {
  const user = await requirePermission(
    "administrative-functions",
  );

  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-10">

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {firstName
            ? `Welcome, ${firstName}!`
            : "Welcome!"}
        </h2>

        <p className="max-w-3xl leading-7 text-neutral-700 dark:text-neutral-300">
          System Admin is the platform-level workspace
          for managing account identities and approved
          access operations.
        </p>
      </section>

      <section className="space-y-4 border-t border-neutral-200 pt-8 dark:border-neutral-800">

        <h2 className="text-lg font-semibold">
          Administration
        </h2>

        <Link
          href="/admin/users"
          className="block rounded-lg border border-neutral-200 bg-white p-5 hover:bg-neutral-50 focus-visible:outline-2 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:bg-neutral-900"
        >
          <h3 className="font-semibold">
            Users & Access
          </h3>

          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            View platform account identities and manage
            approved account access operations. Student
            learning records and teacher-private information
            are not available in this workspace.
          </p>

          <span className="mt-4 inline-block text-sm font-medium underline">
            Open Users & Access
          </span>
        </Link>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<p role="status">Loading overview...</p>}>
      <AdminOverview />
    </Suspense>
  );
}