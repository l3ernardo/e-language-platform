
"use client";

import type { ManagedUser } from "@/lib/admin/user-management";

import {
  ACCOUNT_STATUS_LABELS,
} from "@/lib/admin/account-status";

const ROLE_LABELS: Record<ManagedUser["role"], string> = {
  ADMIN: "System Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
};

export function UserDetails({
  user,
}: {
  user: ManagedUser;
}) {
  return (
    <details className="text-xs">
      <summary className="cursor-pointer font-medium underline underline-offset-2">
        View details
      </summary>

      <dl className="mt-3 min-w-48 space-y-3 rounded-md border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-neutral-950">

        <div>
          <dt className="text-neutral-500">
            Full name
          </dt>
          <dd className="mt-1 font-medium">
            {user.name}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Email address
          </dt>
          <dd className="mt-1 break-all">
            {user.email}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Account role
          </dt>
          <dd className="mt-1 font-medium">
            {ROLE_LABELS[user.role]}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Account status
          </dt>
          <dd className="mt-1">
            {ACCOUNT_STATUS_LABELS[user.status]}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Credential status
          </dt>
          <dd className="mt-1">
            {user.hasCredential
              ? "Configured"
              : "Not configured"}
          </dd>
        </div>

        <div>
          <dt className="text-neutral-500">
            Created
          </dt>
          <dd className="mt-1">
            {new Date(user.createdAt).toLocaleDateString(
              "en-GB",
              { timeZone: "UTC" },
            )}
          </dd>
        </div>
      </dl>
    </details>
  );
}
