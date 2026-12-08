"use client";

import { useActionState, useState } from "react";
import Link from "next/link";

import type {
  ManagedStudent,
} from "@/lib/students/student-management";

import {
  createStudentAction,
  updateStudentAction,
  type StudentFormState,
} from "./actions";

const initialState: StudentFormState = {
  success: false,
  message: "",
};

const inputClass =
  "w-full rounded-md border border-neutral-300 " +
  "bg-transparent px-3 py-2.5 text-sm " +
  "focus-visible:outline-2 dark:border-neutral-700";

export function StudentForm({
  student,
}: {
  student?: ManagedStudent;
}) {
  const isEditing = Boolean(student);

  const emailRequired =
    !isEditing || Boolean(student?.email);

  const [name, setName] = useState(
    student?.name ?? "",
  );

  const [email, setEmail] = useState(
    student?.email ?? "",
  );

  const [phone, setPhone] = useState(
    student?.phone ?? "",
  );

  const [status, setStatus] = useState<
    "ACTIVE" | "INACTIVE" | "ARCHIVED"
  >(student?.status ?? "ACTIVE");

  const [state, formAction, pending] =
    useActionState(
      isEditing
        ? updateStudentAction
        : createStudentAction,
      initialState,
    );

  const emailError = state.fieldErrors?.email;

  return (
    <form
      action={formAction}
      className="max-w-2xl space-y-6 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      {student && (
        <input
          type="hidden"
          name="studentId"
          value={student.id}
        />
      )}

      <div className="space-y-2">
        <label
          htmlFor="name"
          className="block text-sm font-medium"
        >
          Full name *
        </label>

        <input
          id="name"
          name="name"
          required
          minLength={2}
          maxLength={120}
          value={name}
          onChange={(event) =>
            setName(event.target.value)
          }
          autoComplete="name"
          placeholder="Student's full name"
          className={inputClass}
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="email"
          className="block text-sm font-medium"
        >
          Email address{emailRequired ? " *" : ""}
        </label>

        <input
          id="email"
          name="email"
          type="email"
          required={emailRequired}
          maxLength={254}
          value={email}
          onChange={(event) =>
            setEmail(event.target.value)
          }
          autoComplete="email"
          placeholder="student@example.com"
          aria-invalid={Boolean(emailError)}
          aria-describedby={
            emailError
              ? "email-help email-error"
              : "email-help"
          }
          className={`${inputClass} ${
            emailError
              ? "border-red-500"
              : ""
          }`}
        />

        {emailError && (
          <p
            id="email-error"
            role="alert"
            className="text-sm text-red-600 dark:text-red-400"
          >
            {emailError}
          </p>
        )}

        <p
          id="email-help"
          className="text-xs text-neutral-500"
        >
          {emailRequired
            ? "An email address does not automatically create a platform account."
            : "This student was registered without an email address. Add a valid email to complete the contact information."}
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="phone"
          className="block text-sm font-medium"
        >
          Phone number
        </label>

        <input
          id="phone"
          name="phone"
          type="tel"
          maxLength={40}
          value={phone}
          onChange={(event) =>
            setPhone(event.target.value)
          }
          autoComplete="tel"
          placeholder="+55..."
          className={inputClass}
        />
      </div>

      {student && (
        <div className="space-y-2">
          <label
            htmlFor="status"
            className="block text-sm font-medium"
          >
            Academic status
          </label>

          <select
            id="status"
            name="status"
            value={status}
            onChange={(event) =>
              setStatus(
                event.target.value as typeof status,
              )
            }
            className={inputClass}
          >
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <p className="text-xs text-neutral-500">
            Academic status may affect access and
            eligibility for academic activities.
          </p>
        </div>
      )}

      {state.message && (
        <p
          role={state.success ? "status" : "alert"}
          className={`rounded-md p-3 text-sm ${
            state.success
              ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {pending
            ? "Saving..."
            : isEditing
              ? "Save changes"
              : "Register student"}
        </button>

        <Link
          href="/teacher/students"
          className="inline-flex min-h-11 items-center rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium dark:border-neutral-700"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}