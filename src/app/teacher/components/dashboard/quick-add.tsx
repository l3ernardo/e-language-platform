"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  useState,
} from "react";

type QuickAddProps = {
  canScheduleClass: boolean;
};

export function QuickAdd({
  canScheduleClass,
}: QuickAddProps) {
  const [isOpen, setIsOpen] = useState(false);

  const containerRef =
    useRef<HTMLDivElement>(null);

  const triggerRef =
    useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(
      event: PointerEvent,
    ) {
      if (
        event.target instanceof Node &&
        !containerRef.current?.contains(
          event.target,
        )
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(
      event: KeyboardEvent,
    ) {
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener(
      "pointerdown",
      handlePointerDown,
    );

    document.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handlePointerDown,
      );

      document.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [isOpen]);

  const actionClassName =
    "block rounded-md px-3 py-3 text-sm font-medium hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:hover:bg-neutral-800";

  return (
    <div
      ref={containerRef}
      className="relative w-full shrink-0 sm:w-auto"
      onBlur={(event) => {
        if (
          !event.currentTarget.contains(
            event.relatedTarget,
          )
        ) {
          setIsOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="dashboard-quick-add"
        onClick={() =>
          setIsOpen((current) => !current)
        }
        className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-deep-navy px-4 py-2.5 text-sm font-medium text-white hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet sm:w-auto"
      >
        <span
          aria-hidden="true"
          className="text-lg leading-none"
        >
          +
        </span>

        Quick add

        <svg
          aria-hidden="true"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={
            isOpen ? "rotate-180" : ""
          }
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      <div
        id="dashboard-quick-add"
        hidden={!isOpen}
        className="absolute left-0 right-0 z-20 mt-2 rounded-xl border border-brand-border bg-white p-2 text-brand-text shadow-lg dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 sm:left-auto sm:w-64"
      >
        <p className="px-3 py-2 text-xs font-medium text-brand-muted dark:text-neutral-400">
          Create something new
        </p>

        <Link
          href="/teacher/students/create"
          onClick={() => setIsOpen(false)}
          className={actionClassName}
        >
          Register student
        </Link>

        {canScheduleClass ? (
          <Link
            href="/teacher/calendar/lessons/new"
            onClick={() => setIsOpen(false)}
            className={actionClassName}
          >
            Schedule class
          </Link>
        ) : (
          <div className="space-y-2 border-t border-brand-border px-3 py-3 dark:border-neutral-800">
            <p className="text-sm font-medium text-brand-muted dark:text-neutral-400">
              Schedule class
            </p>

            <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">
              Configure your time zone before
              scheduling a class.
            </p>

            <Link
              href="/teacher/calendar/availability"
              onClick={() => setIsOpen(false)}
              className="inline-block text-xs font-medium text-brand-deep-navy underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-100"
            >
              Configure availability
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}