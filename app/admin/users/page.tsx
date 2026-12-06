
import { Suspense } from "react";

import Link from "next/link";
import { requireAdmin } from "@/lib/admin/require-admin";

import { prisma } from "@/lib/prisma";

import { InvitationButton } from "./invitation-button";

async function UsersContent() {
  // Authorization must happen before accessing user records.
  await requireAdmin();

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      banned: true,
      banExpires: true,
      createdAt: true,
      accounts: {
        where: {
          providerId: "credential",
        },
        select: {
          id: true,
        },
},
    },
    orderBy: [
      { createdAt: "desc" },
      { id: "asc" },
    ],
  });

  const now = new Date();

  return (
    <div className="space-y-6">

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">
            User Management
          </h2>

          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
            View registered platform accounts and their access
            permissions.
          </p>
        </div>

        <Link
          href="/admin/users/create"
          className="rounded-md bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-950"
        >
          + Create Teacher
        </Link>
      </section>


      <div className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Total registered accounts
        </p>

        <p className="mt-2 text-3xl font-semibold">
          {users.length}
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">

        <table className="w-full text-left text-sm">

          <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
            <tr>
              <th scope="col" className="px-5 py-4 font-medium">
                User
              </th>
              <th scope="col" className="px-5 py-4 font-medium">
                Role
              </th>
              <th scope="col" className="px-5 py-4 font-medium">
                Status
              </th>
              <th scope="col" className="px-5 py-4 font-medium">
                Created
              </th>
              <th scope="col" className="px-5 py-4 font-medium">
  Actions
</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {users.map((user) => {
              const suspended =
                Boolean(user.banned) &&
                (!user.banExpires || user.banExpires >= now);

              return (
                <tr
                  key={user.id}
                  className="hover:bg-neutral-50 dark:hover:bg-neutral-800"
                >
                  <td className="px-5 py-4">
  {user.role === "TEACHER" &&
  user.accounts.length === 0 &&
  !user.banned ? (
    <InvitationButton userId={user.id} />
  ) : (
    <span className="text-xs text-neutral-500">
      {user.accounts.length > 0
        ? "Credential configured"
        : "—"}
    </span>
  )}
</td>

                  <td className="px-5 py-4">
                    <p className="font-medium">
                      {user.name}
                    </p>

                    <p className="break-all text-xs text-neutral-500 dark:text-neutral-400">
                      {user.email}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <span className="rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium dark:bg-neutral-800">
                      {user.role}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={
                        suspended
                          ? "text-red-700 dark:text-red-400"
                          : "text-green-700 dark:text-green-400"
                      }
                    >
                      {suspended
                        ? "Suspended"
                        : "Not suspended"}
                    </span>
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-neutral-600 dark:text-neutral-400">
                    {user.createdAt.toLocaleDateString(
                      "en-GB",
                      { timeZone: "UTC" },
                    )}
                  </td>
                </tr>
              );
            })}

            {users.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-5 py-10 text-center text-neutral-500"
                >
                  No registered users.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<p role="status">Loading users...</p>}>
      <UsersContent />
    </Suspense>
  );
}