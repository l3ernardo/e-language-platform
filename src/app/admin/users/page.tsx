
import { Suspense } from "react";
import Link from "next/link";

import { getManagedUsers } from "@/lib/admin/user-management";
import { UsersTable } from "./users-table";

async function UsersContent() {
  const users = await getManagedUsers();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            Users & Access
          </h2>

          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            Manage platform account identities and approved
            access operations. Academic profiles and private
            teacher records are not available here.
          </p>
        </div>

        <Link
          href="/admin/users/create"
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-950"
        >
          + Create Teacher
        </Link>
      </section>

      <UsersTable users={users} />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense
      fallback={<p role="status">Loading users...</p>}
    >
      <UsersContent />
    </Suspense>
  );
}