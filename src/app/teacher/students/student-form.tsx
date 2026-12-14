
"use client";

import {
  useActionState,
  useState,
  type HTMLInputTypeAttribute,
} from "react";

import Link from "next/link";

import type {
  ManagedStudent,
} from "@/lib/students/student-management";

import {
  createStudentAction,
  updateStudentAction,
  type StudentFormState,
} from "./actions";

import {
  STATUS_LABELS,
  STATUS_REASON_LABELS,
} from "@/lib/students/student-status-domain";

const initialState: StudentFormState = {
  success: false,
  message: "",
};

const inputClass =
  "w-full rounded-md border border-neutral-300 " +
  "bg-transparent px-3 py-2.5 text-sm " +
  "focus-visible:outline-2 dark:border-neutral-700";

const sectionClass =
  "space-y-4 border-b border-neutral-200 pb-6 " +
  "dark:border-neutral-800";

const proficiencyLevels = [
  "Beginner",
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
];

const commonTimeZones = [
  "America/Sao_Paulo",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Mexico_City",
  "America/Buenos_Aires",
  "Europe/Lisbon",
  "Europe/London",
  "Europe/Paris",
  "Europe/Madrid",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Dubai",
  "Australia/Sydney",
  "UTC",
];

type FormValues = {
  name: string;
  email: string;
  phone: string;

  preferredName: string;
  dateOfBirth: string;
  timeZone: string;

  learningLanguage: string;
  proficiencyLevel: string;
  learningGoals: string;

  guardianName: string;
  guardianEmail: string;
  guardianPhone: string;
};

function getInitialValues(
  student?: ManagedStudent,
): FormValues {
  return {
    name: student?.name ?? "",
    email: student?.email ?? "",
    phone: student?.phone ?? "",

    preferredName:
      student?.preferredName ?? "",

    dateOfBirth:
      student?.dateOfBirth
        ?.toISOString()
        .slice(0, 10) ?? "",

    timeZone:
      student?.timeZone ?? "",

    learningLanguage:
      student?.learningLanguage ?? "",

    proficiencyLevel:
      student?.proficiencyLevel ?? "",

    learningGoals:
      student?.learningGoals ?? "",

    guardianName:
      student?.guardianName ?? "",

    guardianEmail:
      student?.guardianEmail ?? "",

    guardianPhone:
      student?.guardianPhone ?? "",
  };
}

type ProfileFieldProps = {
  name: keyof FormValues;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: HTMLInputTypeAttribute;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  max?: string;
  placeholder?: string;
  autoComplete?: string;
  list?: string;
  error?: string;
  help?: string;
};

function ProfileField({
  name,
  label,
  value,
  onChange,
  type = "text",
  required = false,
  minLength,
  maxLength,
  max,
  placeholder,
  autoComplete,
  list,
  error,
  help,
}: ProfileFieldProps) {
  const describedBy = [
    error ? `${name}-error` : "",
    help ? `${name}-help` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="min-w-0 space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-medium"
      >
        {label}
        {required ? " *" : ""}
      </label>

      <input
        id={name}
        name={name}
        type={type}
        value={value}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        max={max}
        placeholder={placeholder}
        autoComplete={autoComplete}
        list={list}
        onChange={(event) =>
          onChange(event.target.value)
        }
        aria-invalid={Boolean(error)}
        aria-describedby={
          describedBy || undefined
        }
        className={`${inputClass} ${
          error ? "border-red-500" : ""
        }`}
      />

      {error && (
        <p
          id={`${name}-error`}
          role="alert"
          className="text-sm text-red-600 dark:text-red-400"
        >
          {error}
        </p>
      )}

      {help && (
        <p
          id={`${name}-help`}
          className="text-xs text-neutral-500"
        >
          {help}
        </p>
      )}
    </div>
  );
}

export function StudentForm({
  student,
}: {
  student?: ManagedStudent;
}) {
  const isEditing = Boolean(student);

  const emailRequired =
    !isEditing || Boolean(student?.email);

  const [values, setValues] =
    useState<FormValues>(
      () => getInitialValues(student),
    );

  const [state, formAction, pending] =
    useActionState(
      isEditing
        ? updateStudentAction
        : createStudentAction,
      initialState,
    );

  const fieldErrors =
    state.fieldErrors ?? {};

  function updateField(
    field: keyof FormValues,
    value: string,
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function fieldProps(
    name: keyof FormValues,
  ) {
    return {
      name,
      value: values[name],

      onChange: (value: string) =>
        updateField(name, value),

      error: fieldErrors[name],
    };
  }

  const today =
    new Date().toISOString().slice(0, 10);

  return (
    <form
      action={formAction}
      className={`space-y-6 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900 ${
        isEditing
          ? "max-w-4xl"
          : "max-w-2xl"
      }`}
    >
      {student && (
        <input
          type="hidden"
          name="studentId"
          value={student.id}
        />
      )}

      <fieldset
        disabled={pending}
        className="space-y-6"
      >
        <section
          aria-labelledby="personal-fields-heading"
          className={sectionClass}
        >
          <div className="space-y-1">
            <h3
              id="personal-fields-heading"
              className="text-base font-semibold"
            >
              Personal information
            </h3>

            <p className="text-sm text-neutral-500">
              {isEditing
                ? "Manage the student contact and personal details."
                : "Enter the required information to register a student."}
            </p>
          </div>

          <div
            className={`grid gap-4 ${
              isEditing
                ? "md:grid-cols-2"
                : ""
            }`}
          >
            <ProfileField
              {...fieldProps("name")}
              label="Full name"
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              placeholder="Full name"
            />

            {isEditing && (
              <ProfileField
                {...fieldProps(
                  "preferredName",
                )}
                label="Preferred name"
                maxLength={120}
                placeholder="Preferred name"
              />
            )}

            <ProfileField
              {...fieldProps("email")}
              label="Email address"
              type="email"
              required={emailRequired}
              maxLength={254}
              autoComplete="email"
              placeholder="student@example.com"
              help={
                emailRequired
                  ? "An email address does not automatically create a platform account."
                  : "This student was registered without an email address. Add a valid email to complete the contact information."
              }
            />

            <ProfileField
              {...fieldProps("phone")}
              label="Phone number"
              type="tel"
              maxLength={40}
              autoComplete="tel"
              placeholder="+55..."
            />

            {isEditing && (
              <>
                <ProfileField
                  {...fieldProps(
                    "dateOfBirth",
                  )}
                  label="Date of birth"
                  type="date"
                  max={today}
                  autoComplete="bday"
                />

                <ProfileField
                  {...fieldProps("timeZone")}
                  label="Time zone"
                  list="student-time-zones"
                  maxLength={100}
                  placeholder="Select or enter a time zone"
                  help="Use an IANA time zone, such as America/Sao_Paulo."
                />

                <datalist id="student-time-zones">
                  {commonTimeZones.map(
                    (timeZone) => (
                      <option
                        key={timeZone}
                        value={timeZone}
                      />
                    ),
                  )}
                </datalist>
              </>
            )}
          </div>
        </section>

        {isEditing && (
          <>
            <section
              aria-labelledby="academic-fields-heading"
              className={sectionClass}
            >
              <div className="space-y-1">
                <h3
                  id="academic-fields-heading"
                  className="text-base font-semibold"
                >
                  Academic information
                </h3>

                <p className="text-sm text-neutral-500">
                  Record the current learning
                  language, level and goals.
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <ProfileField
                  {...fieldProps(
                    "learningLanguage",
                  )}
                  label="Learning language"
                  maxLength={100}
                  placeholder="e.g. English"
                  list="student-languages"
                />

                <datalist id="student-languages">
                  <option value="English" />
                  <option value="Portuguese" />
                  <option value="Spanish" />
                  <option value="French" />
                  <option value="German" />
                  <option value="Italian" />
                  <option value="Japanese" />
                </datalist>

                <ProfileField
                  {...fieldProps(
                    "proficiencyLevel",
                  )}
                  label="Proficiency level"
                  maxLength={50}
                  placeholder="Select or enter a level"
                  list="student-proficiency-levels"
                  help="Choose an existing level or enter a classification appropriate to the language."
                />

                <datalist id="student-proficiency-levels">
                  {proficiencyLevels.map(
                    (level) => (
                      <option
                        key={level}
                        value={level}
                      />
                    ),
                  )}
                </datalist>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="learningGoals"
                  className="block text-sm font-medium"
                >
                  Learning goals
                </label>

                <textarea
                  id="learningGoals"
                  name="learningGoals"
                  value={values.learningGoals}
                  rows={5}
                  maxLength={5000}
                  onChange={(event) =>
                    updateField(
                      "learningGoals",
                      event.target.value,
                    )
                  }
                  placeholder="Describe the learning objectives, priorities and expected outcomes."
                  aria-invalid={Boolean(
                    fieldErrors.learningGoals,
                  )}
                  aria-describedby={
                    fieldErrors.learningGoals
                      ? "learningGoals-help learningGoals-error"
                      : "learningGoals-help"
                  }
                  className={`${inputClass} ${
                    fieldErrors.learningGoals
                      ? "border-red-500"
                      : ""
                  }`}
                />

                {fieldErrors.learningGoals && (
                  <p
                    id="learningGoals-error"
                    role="alert"
                    className="text-sm text-red-600 dark:text-red-400"
                  >
                    {fieldErrors.learningGoals}
                  </p>
                )}

                <p
                  id="learningGoals-help"
                  className="text-xs text-neutral-500"
                >
                  {values.learningGoals.length}
                  /5000 characters
                </p>
              </div>
            </section>

            <section
              aria-labelledby="guardian-fields-heading"
              className={sectionClass}
            >
              <div className="space-y-1">
                <h3
                  id="guardian-fields-heading"
                  className="text-base font-semibold"
                >
                  Parent / Guardian information
                </h3>

                <p className="text-sm text-neutral-500">
                  Optional contact information,
                  particularly relevant for
                  younger learners.
                </p>
              </div>

              <ProfileField
                {...fieldProps("guardianName")}
                label="Parent / Guardian name"
                maxLength={120}
                placeholder="Full name"
              />

              <div className="grid gap-4 md:grid-cols-2">
                <ProfileField
                  {...fieldProps(
                    "guardianEmail",
                  )}
                  label="Contact email"
                  type="email"
                  maxLength={254}
                  placeholder="guardian@example.com"
                />

                <ProfileField
                  {...fieldProps(
                    "guardianPhone",
                  )}
                  label="Contact phone"
                  type="tel"
                  maxLength={40}
                  placeholder="+55..."
                />
              </div>
            </section>
          </>
        )}
      </fieldset>

      {student && (
        <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <p className="text-xs font-medium text-neutral-500">
            Academic status
          </p>

          <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
              student.status === "ACTIVE"
                ? "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300"
                : student.status === "INACTIVE"
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  : "bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            }`}
          >
            {STATUS_LABELS[student.status]}
          </span>

          {student.statusReason && (
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {
                STATUS_REASON_LABELS[
                  student.statusReason
                ]
              }
            </p>
          )}

          <p className="text-xs text-neutral-500">
            Academic status is managed
            separately from student profile
            information.
          </p>
        </div>
      )}

      {!isEditing && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <p className="text-sm font-medium text-amber-900 dark:text-amber-200">
            Initial academic status: Inactive
          </p>

          <p className="mt-1 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
            The student will be registered as
            awaiting payment confirmation.
            Activate the student after
            registration and payment have been
            confirmed.
          </p>
        </div>
      )}

      {state.message && (
        <p
          role={
            state.success
              ? "status"
              : "alert"
          }
          className={`rounded-md p-3 text-sm ${
            state.success
              ? "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-300"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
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
          href={
            student
              ? `/teacher/students/${encodeURIComponent(student.id)}`
              : "/teacher/students"
          }
          className="inline-flex min-h-11 items-center rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium dark:border-neutral-700"
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
