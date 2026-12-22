
"use client";

import {
  useActionState,
  useState,
} from "react";

import type {
  StudentTeacherNoteEntry,
} from "@/lib/students/student-notes-service";

import {
  createStudentNoteAction,
  updateStudentNoteAction,
  type StudentNoteFormState,
} from "../student-notes-actions";

const initialState: StudentNoteFormState = {
  success: false,
  message: "",
};

const primaryButtonClass =
  "inline-flex min-h-10 items-center justify-center " +
  "rounded-md bg-brand-deep-navy px-4 py-2 text-sm " +
  "font-medium text-white disabled:opacity-50 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet";

const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center " +
  "rounded-md border border-brand-border px-4 py-2 " +
  "text-sm font-medium text-brand-deep-navy hover:bg-brand-surface disabled:opacity-50 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet " +
  "dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(value);
}

type NoteEditorProps = {
  studentId: string;
  note?: StudentTeacherNoteEntry;
  onCancel: () => void;
  onSaved: (message: string) => void;
};

function NoteEditor({
  studentId,
  note,
  onCancel,
  onSaved,
}: NoteEditorProps) {
  const [content, setContent] =
    useState(note?.content ?? "");

  const [state, formAction, pending] =
    useActionState(
      async (
        previousState: StudentNoteFormState,
        formData: FormData,
      ) => {
        const result = note
          ? await updateStudentNoteAction(
              previousState,
              formData,
            )
          : await createStudentNoteAction(
              previousState,
              formData,
            );

        if (result.success) {
          onSaved(result.message);
        }

        return result;
      },
      initialState,
    );

  const fieldId = note
    ? `note-${note.id}`
    : "new-private-note";

  const hasConflict =
    state.code === "CONFLICT";

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-brand-border bg-brand-surface p-4 dark:border-neutral-700 dark:bg-neutral-900"
    >
      <input
        type="hidden"
        name="studentId"
        value={studentId}
      />

      {note && (
        <>
          <input
            type="hidden"
            name="noteId"
            value={note.id}
          />

          <input
            type="hidden"
            name="expectedRevision"
            value={note.revision}
          />
        </>
      )}

      <div className="space-y-2">
        <label
          htmlFor={fieldId}
          className="block text-sm font-medium text-brand-deep-navy dark:text-neutral-100"
        >
          {note
            ? "Edit private note"
            : "New private note"}
        </label>

        <textarea
          id={fieldId}
          name="content"
          value={content}
          required
          rows={5}
          maxLength={5000}
          disabled={pending}
          onChange={(event) =>
            setContent(event.target.value)
          }
          aria-describedby={`${fieldId}-help`}
          placeholder="Record relevant academic observations..."
          className="w-full rounded-md border border-brand-border bg-white px-3 py-2.5 text-sm text-brand-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
        />

        <p
          id={`${fieldId}-help`}
          className="text-xs text-brand-muted dark:text-neutral-400"
        >
          {content.length}/5000 characters.
          This note is private and is not
          shared with the student.
        </p>
      </div>

      {state.message && !state.success && (
        <p
          role="alert"
          className="rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={
            pending ||
            !content.trim() ||
            hasConflict
          }
          className={primaryButtonClass}
        >
          {pending
            ? "Saving..."
            : note
              ? "Save changes"
              : "Add note"}
        </button>

        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          className={secondaryButtonClass}
        >
          Cancel
        </button>

        {hasConflict && (
          <button
            type="button"
            onClick={() =>
              window.location.reload()
            }
            className={secondaryButtonClass}
          >
            Refresh profile
          </button>
        )}
      </div>
    </form>
  );
}

export function StudentPrivateNotes({
  studentId,
  notes,
}: {
  studentId: string;
  notes: StudentTeacherNoteEntry[];
}) {
  const [adding, setAdding] =
    useState(false);

  const [editingNote, setEditingNote] =
    useState<StudentTeacherNoteEntry | null>(
      null,
    );

  const [message, setMessage] =
    useState("");

  function handleSaved(
    successMessage: string,
  ) {
    setAdding(false);
    setEditingNote(null);
    setMessage(successMessage);
  }

  function startAdding() {
    setMessage("");
    setEditingNote(null);
    setAdding(true);
  }

  function startEditing(
    note: StudentTeacherNoteEntry,
  ) {
    setMessage("");
    setAdding(false);
    setEditingNote(note);
  }

  return (
    <section
      aria-labelledby="private-notes-heading"
      className="space-y-5 rounded-xl border border-brand-border bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="private-notes-heading"
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
          >
            Teacher’s Private Notes
          </h2>

          <p className="text-xs text-brand-muted dark:text-neutral-400">
            Teacher only. These notes are not
            visible to students.
          </p>
        </div>

        {!adding && !editingNote && (
          <button
            type="button"
            onClick={startAdding}
            className={primaryButtonClass}
          >
            + Add note
          </button>
        )}
      </div>

      {message && (
        <p
          role="status"
          className="rounded-md bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300"
        >
          {message}
        </p>
      )}

      {adding && (
        <NoteEditor
          studentId={studentId}
          onCancel={() => setAdding(false)}
          onSaved={handleSaved}
        />
      )}

      {notes.length === 0 && !adding && (
        <div className="rounded-xl border border-dashed border-brand-border bg-brand-surface p-5 dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
            No private notes recorded yet
          </p>

          <p className="mt-1 text-sm text-brand-muted dark:text-neutral-400">
            Add observations about learning
            preferences, academic needs or
            relevant teaching context.
          </p>
        </div>
      )}

      {notes.length > 0 && (
        <ul className="divide-y divide-brand-border dark:divide-neutral-800">
          {notes.map((note) => (
            <li
              key={note.id}
              className="space-y-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-brand-deep-navy dark:text-neutral-100">
                    {note.author.name}
                  </p>

                  <p className="text-xs text-brand-muted dark:text-neutral-400">
                    <time
                      dateTime={
                        note.createdAt.toISOString()
                      }
                    >
                      {formatDate(
                        note.createdAt,
                      )}
                    </time>

                    {note.revision > 0 && (
                      <>
                        {" · Edited "}
                        <time
                          dateTime={
                            note.updatedAt.toISOString()
                          }
                        >
                          {formatDate(
                            note.updatedAt,
                          )}
                        </time>
                      </>
                    )}
                  </p>
                </div>

                {note.canEdit &&
                  !adding &&
                  !editingNote && (
                    <button
                      type="button"
                      aria-label={`Edit note by ${note.author.name} from ${formatDate(note.createdAt)}`}
                      onClick={() =>
                        startEditing(note)
                      }
                      className={secondaryButtonClass}
                    >
                      Edit
                    </button>
                  )}
              </div>

              {editingNote?.id === note.id ? (
                <NoteEditor
                  key={`${editingNote.id}:${editingNote.revision}`}
                  studentId={studentId}
                  note={editingNote}
                  onCancel={() =>
                    setEditingNote(null)
                  }
                  onSaved={handleSaved}
                />
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-brand-text dark:text-neutral-200">
                  {note.content}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
