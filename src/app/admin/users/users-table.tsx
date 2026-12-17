
"use client";

import { useState } from "react";

import {
  ACCOUNT_STATUS_LABELS,
  type AccountStatus,
} from "@/lib/admin/account-status";

import type { ManagedUser } from "@/lib/admin/user-management";

import { InvitationButton } from "./invitation-button";
import { AccountManagementButton } from "./account-management-button";
import { RoleManagementButton } from "./role-management-button";
import { UserDetails } from "./user-details";

const ROLE_LABELS: Record<ManagedUser["role"], string> = {
  ADMIN: "System Admin",
  TEACHER: "Teacher",
  STUDENT: "Student",
  PARENT: "Parent",
};

const STATUS_STYLES: Record<AccountStatus, string> = {
  ACTIVE:
    "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300",
  PENDING_ACTIVATION:
    "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  SUSPENDED:
    "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
};

export function UsersTable({
  users,
}: {
  users: ManagedUser[];
}) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  const query = search.trim().toLowerCase();

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query);

    const matchesRole =
      role === "ALL" || user.role === role;

    const matchesStatus =
      status === "ALL" || user.status === status;

    return (
      matchesSearch &&
      matchesRole &&
      matchesStatus
    );
  });

  const counters = [
    {
      label: "Total accounts",
      value: users.length,
    },
    {
      label: "Active accounts",
      value: users.filter(
        (user) => user.status === "ACTIVE",
      ).length,
    },
    {
      label: "Pending activation",
      value: users.filter(
        (user) =>
          user.status === "PENDING_ACTIVATION",
      ).length,
    },
    {
      label: "Suspended",
      value: users.filter(
        (user) => user.status === "SUSPENDED",
      ).length,
    },
  ];

  function clearFilters() {
    setSearch("");
    setRole("ALL");
    setStatus("ALL");
  }

  const inputClass =
    "w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2.5 text-sm focus-visible:outline-2 dark:border-neutral-700";

  return (
    <div className="space-y-6">

      {/* Account counters */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {counters.map((counter) => (
          <div
            key={counter.label}
            className="rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {counter.label}
            </p>

            <p className="mt-2 text-3xl font-semibold">
              {counter.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search and filters */}
      <section
        aria-label="User filters"
        className="space-y-4 rounded-lg border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <div className="grid gap-4 md:grid-cols-3">

          <div className="space-y-2">
            <label
              htmlFor="user-search"
              className="block text-sm font-medium"
            >
              Search
            </label>

            <input
              id="user-search"
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search name or email..."
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="role-filter"
              className="block text-sm font-medium"
            >
              Role
            </label>

            <select
              id="role-filter"
              value={role}
              onChange={(event) =>
                setRole(event.target.value)
              }
              className={inputClass}
            >
              <option value="ALL">All roles</option>
              <option value="ADMIN">System Admin</option>
              <option value="TEACHER">Teacher</option>
              <option value="STUDENT">Student</option>
              <option value="PARENT">Parent</option>
            </select>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="status-filter"
              className="block text-sm font-medium"
            >
              Status
            </label>

            <select
              id="status-filter"
              value={status}
              onChange={(event) =>
                setStatus(event.target.value)
              }
              className={inputClass}
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PENDING_ACTIVATION">
                Pending activation
              </option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p
            role="status"
            className="text-sm text-neutral-500"
          >
            Showing {filteredUsers.length} of {users.length} accounts
          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium underline"
          >
            Clear filters
          </button>
        </div>
      </section>

      {/* Users table */}
      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full text-left text-sm">

          <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
            <tr>
              {[
                "Account",
                "Role",
                "Status",
                "Created",
                "Credential",
                "Actions",
              ].map((heading) => (
                <th
                  key={heading}
                  scope="col"
                  className="px-5 py-4 font-medium"
                >
                  {heading}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {filteredUsers.map((user) => (
              <tr
                key={user.id}
                className="hover:bg-neutral-50 dark:hover:bg-neutral-800"
              >
                {/* User */}
                <td className="px-5 py-4 align-top">
                  <p className="font-medium">
                    {user.name}
                  </p>

                  <p className="break-all text-xs text-neutral-500">
                    {user.email}
                  </p>

                  <div className="mt-3">
                    <UserDetails user={user} />
                  </div>
                </td>

                {/* Role */}
                <td className="px-5 py-4 align-top">
                  <span className="rounded-md bg-neutral-100 px-2.5 py-1 text-xs font-medium dark:bg-neutral-800">
                    {ROLE_LABELS[user.role]}
                  </span>
                </td>

                {/* Status */}
                <td className="px-5 py-4 align-top">
                  <span
                    className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ${
                      STATUS_STYLES[user.status]
                    }`}
                  >
                    {ACCOUNT_STATUS_LABELS[user.status]}
                  </span>
                </td>

                {/* Created date */}
                <td className="whitespace-nowrap px-5 py-4 align-top text-neutral-500">
                  {new Date(
                    user.createdAt,
                  ).toLocaleDateString("en-GB", {
                    timeZone: "UTC",
                  })}
                </td>

                {/* Credential activation presence */}
                <td className="px-5 py-4 align-top text-sm text-neutral-600 dark:text-neutral-400">
                  {user.hasCredential ? "Configured" : "Not configured"}
                </td>

                {/* Account actions */}
                <td className="px-5 py-4 align-top">
                  <div className="space-y-3">

                    {/* Invitation management */}
                    {user.role === "TEACHER" &&
                    user.status === "PENDING_ACTIVATION" ? (
                      <InvitationButton userId={user.id} />
                    ) : null}

                    {/* Suspension and reactivation */}
                    {(user.role === "TEACHER" ||
                      user.role === "STUDENT") && (
                      <AccountManagementButton
                        userId={user.id}
                        suspended={
                          user.status === "SUSPENDED"
                        }
                      />
                    )}

                    {/* Controlled role changes */}
                    {user.status === "PENDING_ACTIVATION" &&
                      (user.role === "TEACHER" ||
                        user.role === "STUDENT") && (
                        <RoleManagementButton
                          key={`${user.id}:${ROLE_LABELS[user.role]}`}
                          userId={user.id}
                          currentRole={ROLE_LABELS[user.role]}
                        />
                      )}

                    {/* Protected administrator */}
                    {user.role === "ADMIN" && (
                      <p className="text-xs text-neutral-500">
                        Protected account
                      </p>
                    )}

                  </div>
                </td>
              </tr>
            ))}

            {filteredUsers.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-neutral-500"
                >
                  {users.length === 0
                    ? "No platform accounts have been created yet."
                    : "No accounts match the current search and filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
